import "server-only";
import { eq } from "drizzle-orm";
import { cache } from "react";
import Stripe from "stripe";
import { db } from "@/db";
import { subscriptions, user } from "@/db/schema";
import { env } from "@/lib/env";
import { legalOwner } from "@/lib/legal";
import { describeError } from "@/lib/log";
import { sendMail } from "@/lib/mail";
import { formatPrice, FREE_PLAN, hasAccess, planOf, withdrawalDeadline, type Language, type Plan, type RecurringPrice } from "@/lib/plan";

/*
 * Cobro opcional. Sin claves de Stripe, la app es gratis y nada de esto actúa.
 * La verdad está en Stripe: aquí solo se guarda una copia, que se vuelve a pedir entera en cada aviso.
 * La cuenta de Stripe puede tener otros proyectos: los clientes que no son de esta app se ignoran.
 */
const PROJECT = { proyecto: "finanzas" };
let client: Stripe | undefined;
const stripe = () => (client ??= new Stripe(env().STRIPE_SECRET_KEY!, { timeout: 10_000, maxNetworkRetries: 1, telemetry: false, httpClient: Stripe.createFetchHttpClient() }));

export const billingEnabled = () => Boolean(env().STRIPE_SECRET_KEY);

export const getPlan = cache(async (userId: string): Promise<Plan> => {
  if (!billingEnabled()) return FREE_PLAN;
  const [row] = await db()
    .select({ createdAt: user.createdAt, email: user.email, verified: user.emailVerified, subscription: subscriptions })
    .from(user)
    .leftJoin(subscriptions, eq(subscriptions.userId, user.id))
    .where(eq(user.id, userId));
  if (!row || (row.verified && env().FREE_ACCOUNT_EMAILS.includes(row.email.toLowerCase()))) return FREE_PLAN;
  return planOf({ createdAt: row.createdAt, trialDays: env().TRIAL_DAYS, subscription: row.subscription });
});

export const canWrite = async (userId: string) => (await getPlan(userId)).state !== "ended";
export const PLAN_ENDED = "Tu prueba o tu suscripción ha terminado. Suscríbete en Configuración para volver a añadir y editar: tus datos siguen aquí.";

/** Copia el estado de Stripe. El bloqueo ordena los avisos simultáneos, para que no gane uno antiguo. */
export async function syncCustomer(customerId: string) {
  const started = await db().transaction(async (tx) => {
    const own = eq(subscriptions.customerId, customerId);
    const [row] = await tx.select().from(subscriptions).where(own).for("update");
    if (!row) return;
    const { data } = await stripe().subscriptions.list({ customer: customerId, status: "all", limit: 20 });
    const current = data.find((s) => hasAccess(s.status)) ?? data[0];
    const end = current?.items.data[0]?.current_period_end;
    const startedAt = current && hasAccess(current.status) ? new Date(current.start_date * 1000) : row.startedAt;
    await tx
      .update(subscriptions)
      .set({
        status: current?.status ?? null,
        currentPeriodEnd: end ? new Date(end * 1000) : null,
        cancelAtPeriodEnd: Boolean(current?.cancel_at_period_end || current?.cancel_at),
        startedAt,
      })
      .where(own);
    return startedAt && startedAt.getTime() !== row.startedAt?.getTime() ? { userId: row.userId, startedAt } : null;
  });
  // Solo quien ve el cambio llega aquí: la confirmación del contrato sale una vez aunque Stripe repita el aviso.
  if (started) await confirmContract(started.userId, started.startedAt).catch((error) => console.error("Confirmación de suscripción sin enviar:", describeError(error)));
}

const formatDate = (date: Date) => new Intl.DateTimeFormat("es-ES", { dateStyle: "long", timeZone: "Europe/Lisbon" }).format(date);
const person = async (userId: string) => (await db().select({ email: user.email, name: user.name }).from(user).where(eq(user.id, userId)))[0];

/** Confirmación del contrato en soporte duradero (Decreto-Lei 24/2014, art. 6). */
async function confirmContract(userId: string, startedAt: Date) {
  const [{ email }, price] = await Promise.all([person(userId), priceLabel()]);
  const owner = legalOwner();
  await sendMail(email, "Tu suscripción está activa", "Guarda este correo: es la confirmación de tu contrato.", { label: "Ver mi suscripción", url: `${env().APP_URL}/settings#suscripcion` }, {
    lines: [
      `Servicio: suscripción a FinanzasAPP, contratada el ${formatDate(startedAt)}.`,
      ...(price ? [`Precio: ${price}, impuestos incluidos. Se renueva sola hasta que la canceles.`] : []),
      "Cancelar: cuando quieras desde Configuración. Conservas el acceso hasta el final del periodo pagado.",
      `Desistir: hasta el ${formatDate(withdrawalDeadline(startedAt, startedAt)!)}, sin dar motivos, con el botón «Desistir del contrato aquí» de Configuración o escribiendo a ${owner.email}. Te devolvemos todo lo pagado.`,
      `Prestador: ${[owner.name, owner.taxId && `NIF ${owner.taxId}`, owner.address, owner.email, owner.phone].filter(Boolean).join(", ")}.`,
      `Condiciones completas y modelo de desistimiento: ${env().APP_URL}/legal/terminos`,
    ],
    footer: "Recibes este correo porque te has suscrito a FinanzasAPP.",
  });
}

export class WithdrawalClosed extends Error {}

/**
 * Desistimiento en 14 días: devuelve lo pagado, cancela al momento y acusa recibo.
 * Primero devuelve y después cancela: si algo falla a medias, se puede repetir sin devolver dos veces.
 */
export async function withdraw(userId: string) {
  const customer = await findCustomer(userId);
  if (!customer) throw new WithdrawalClosed();
  const { data } = await stripe().subscriptions.list({ customer, status: "all", limit: 20 });
  const current = data.find((s) => hasAccess(s.status));
  if (!current || !withdrawalDeadline(new Date(current.start_date * 1000))) throw new WithdrawalClosed();
  const invoices = await stripe().invoices.list({ customer, subscription: current.id, status: "paid", limit: 20, expand: ["data.payments"] });
  for (const payment of invoices.data.flatMap((invoice) => invoice.payments?.data ?? [])) {
    const intent = payment.payment.payment_intent;
    if (payment.status !== "paid" || !intent) continue;
    const id = typeof intent === "string" ? intent : intent.id;
    try {
      await stripe().refunds.create({ payment_intent: id, reason: "requested_by_customer", metadata: { ...PROJECT, motivo: "desistimiento" } }, { idempotencyKey: `finanzas-desistir-${id}` });
    } catch (error) {
      if (!(error instanceof Stripe.errors.StripeError && error.code === "charge_already_refunded")) throw error;
    }
  }
  await stripe().subscriptions.cancel(current.id, { prorate: false, invoice_now: false });
  const now = new Date();
  await db().update(subscriptions).set({ withdrawnAt: now }).where(eq(subscriptions.userId, userId));
  await syncCustomer(customer);
  const { email, name } = await person(userId);
  const at = new Intl.DateTimeFormat("es-ES", { dateStyle: "long", timeStyle: "long", timeZone: "Europe/Lisbon" }).format(now);
  // El desistimiento ya es efectivo: si el correo falla, no se deshace.
  await sendMail(email, "Hemos recibido tu desistimiento", "Tu suscripción queda sin efecto y no se te cobrará nada más. Guarda este correo como acuse de recibo.", { label: "Abrir FinanzasAPP", url: `${env().APP_URL}/settings#suscripcion` }, {
    lines: [
      `Titular: ${name} (${email}).`,
      `Contrato: suscripción a FinanzasAPP, contratada el ${formatDate(new Date(current.start_date * 1000))}.`,
      `Recibido: ${at}.`,
      "Reembolso: todo lo pagado, a la misma tarjeta. Tu banco puede tardar entre 5 y 10 días en mostrarlo.",
    ],
    footer: "Tus datos siguen en la app: puedes verlos, descargarlos o borrarlos.",
  }).catch((error) => console.error("Acuse de desistimiento sin enviar:", describeError(error)));
}

const findCustomer = async (userId: string) =>
  (await db().select({ id: subscriptions.customerId }).from(subscriptions).where(eq(subscriptions.userId, userId)))[0]?.id;

/** Al volver de pagar no hace falta esperar al aviso de Stripe. */
export async function refreshPlan(userId: string) {
  const customer = await findCustomer(userId);
  if (customer) await syncCustomer(customer);
}

async function ensureCustomer(userId: string) {
  const existing = await findCustomer(userId);
  if (existing) return existing;
  const { email, name } = await person(userId);
  // La misma clave evita crear dos clientes si se pulsa dos veces.
  const customer = await stripe().customers.create({ email, name, preferred_locales: ["es"], metadata: { ...PROJECT, userId } }, { idempotencyKey: `finanzas-cliente-${userId}` });
  await db().insert(subscriptions).values({ userId, customerId: customer.id }).onConflictDoNothing();
  return (await findCustomer(userId))!;
}

async function portal(customer: string) {
  const session = await stripe().billingPortal.sessions.create({ customer, configuration: env().STRIPE_PORTAL_CONFIG_ID, locale: "es", return_url: `${env().APP_URL}/settings?suscripcion=lista` });
  return session.url;
}

/** Dirección de Stripe para pagar o, si ya hay suscripción, para gestionarla. La tarjeta nunca pasa por esta app. */
export async function billingUrl(userId: string): Promise<string> {
  const customer = await ensureCustomer(userId);
  await syncCustomer(customer);
  const [row] = await db().select({ status: subscriptions.status }).from(subscriptions).where(eq(subscriptions.userId, userId));
  if (hasAccess(row.status) || row.status === "unpaid" || row.status === "paused") return portal(customer);
  const price = env().STRIPE_PRICE_ID!;
  // Una sola página de pago abierta por persona: así no se puede pagar dos veces desde dos pestañas.
  const open = await stripe().checkout.sessions.list({ customer, status: "open", limit: 10 });
  const reusable = open.data.find((s) => s.metadata?.price === price && s.url);
  for (const old of open.data) if (old !== reusable) await stripe().checkout.sessions.expire(old.id);
  if (reusable) return reusable.url!;
  const session = await stripe().checkout.sessions.create({
    mode: "subscription",
    customer,
    client_reference_id: userId,
    line_items: [{ price, quantity: 1 }],
    allowed_payment_method_types: ["card"], // cobro inmediato: permite devolverlo entero si alguien desiste
    metadata: { ...PROJECT, price },
    subscription_data: { metadata: { ...PROJECT, userId } },
    custom_text: {
      submit: {
        message: `Al pulsar el botón te obligas a pagar ahora y en cada renovación, hasta que canceles. Aceptas los [términos](${env().APP_URL}/legal/terminos) y pides que el servicio empiece ya. Tienes 14 días para desistir y te devolvemos todo lo pagado.`,
      },
    },
    locale: "es",
    success_url: `${env().APP_URL}/settings?suscripcion=lista`,
    cancel_url: `${env().APP_URL}/settings`,
  });
  return session.url!;
}

/** Antes de borrar la cuenta: elimina al cliente en Stripe, lo que cancela sus cobros. Si falla, la cuenta no se borra. */
export async function closeBilling(userId: string) {
  if (!billingEnabled()) return;
  const customer = await findCustomer(userId);
  if (!customer) return;
  try {
    await stripe().customers.del(customer);
  } catch (error) {
    if (!(error instanceof Stripe.errors.StripeError && error.code === "resource_missing")) throw error;
  }
}

/** Comprueba la firma y procesa un aviso. Devuelve false si no viene de Stripe. */
export async function handleWebhook(body: string, signature: string): Promise<boolean> {
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(body, signature, env().STRIPE_WEBHOOK_SECRET!);
  } catch {
    return false;
  }
  if (event.type === "checkout.session.completed" || event.type.startsWith("customer.subscription.")) {
    const { customer } = event.data.object as { customer?: string | { id: string } | null };
    const id = typeof customer === "string" ? customer : customer?.id;
    if (id) await syncCustomer(id);
  }
  return true;
}

let cachedPrice: { value: RecurringPrice | null; until: number } | undefined;
/** Precio tal como está en Stripe, para no repetirlo aquí. Si Stripe no responde, no se muestra. */
export async function priceLabel(language: Language = "es"): Promise<string | null> {
  if (!billingEnabled()) return null;
  if (!cachedPrice || cachedPrice.until <= Date.now()) {
    try {
      cachedPrice = { value: await stripe().prices.retrieve(env().STRIPE_PRICE_ID!), until: Date.now() + 3_600_000 };
    } catch (error) {
      console.error("No se ha podido leer el precio en Stripe:", error instanceof Error ? error.message : error);
      cachedPrice = { value: cachedPrice?.value ?? null, until: Date.now() + 60_000 };
    }
  }
  return cachedPrice.value && formatPrice(cachedPrice.value, language);
}
