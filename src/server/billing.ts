import "server-only";
import { eq } from "drizzle-orm";
import { cache } from "react";
import Stripe from "stripe";
import { db } from "@/db";
import { subscriptions, user } from "@/db/schema";
import { env } from "@/lib/env";
import { formatPrice, FREE_PLAN, hasAccess, planOf, type Plan } from "@/lib/plan";

/*
 * Cobro opcional. Sin claves de Stripe, la app es gratis y nada de esto actúa.
 * La verdad está en Stripe: aquí solo se guarda una copia, que se vuelve a pedir entera en cada aviso.
 */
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
  await db().transaction(async (tx) => {
    const own = eq(subscriptions.customerId, customerId);
    const [row] = await tx.select().from(subscriptions).where(own).for("update");
    if (!row) return;
    const { data } = await stripe().subscriptions.list({ customer: customerId, status: "all", limit: 20 });
    const current = data.find((s) => hasAccess(s.status)) ?? data[0];
    const end = current?.items.data[0]?.current_period_end;
    await tx
      .update(subscriptions)
      .set({
        status: current?.status ?? null,
        currentPeriodEnd: end ? new Date(end * 1000) : null,
        cancelAtPeriodEnd: Boolean(current?.cancel_at_period_end || current?.cancel_at),
      })
      .where(own);
  });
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
  const [person] = await db().select({ email: user.email, name: user.name }).from(user).where(eq(user.id, userId));
  // La misma clave evita crear dos clientes si se pulsa dos veces.
  const customer = await stripe().customers.create({ email: person.email, name: person.name, preferred_locales: ["es"], metadata: { userId } }, { idempotencyKey: `finanzas-cliente-${userId}` });
  await db().insert(subscriptions).values({ userId, customerId: customer.id }).onConflictDoNothing();
  return (await findCustomer(userId))!;
}

async function portal(customer: string) {
  const session = await stripe().billingPortal.sessions.create({ customer, locale: "es", return_url: `${env().APP_URL}/settings?suscripcion=lista` });
  return session.url;
}

/** Dirección de Stripe para pagar o, si ya hay suscripción, para gestionarla. La tarjeta nunca pasa por esta app. */
export async function billingUrl(userId: string): Promise<string> {
  const customer = await ensureCustomer(userId);
  await syncCustomer(customer);
  const [row] = await db().select({ status: subscriptions.status }).from(subscriptions).where(eq(subscriptions.userId, userId));
  if (hasAccess(row.status) || row.status === "unpaid" || row.status === "paused") return portal(customer);
  const session = await stripe().checkout.sessions.create({
    mode: "subscription",
    customer,
    client_reference_id: userId,
    line_items: [{ price: env().STRIPE_PRICE_ID!, quantity: 1 }],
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

let price: { label: string | null; until: number } | undefined;
/** Precio tal como está en Stripe, para no repetirlo aquí. Si Stripe no responde, no se muestra. */
export async function priceLabel(): Promise<string | null> {
  if (!billingEnabled()) return null;
  if (price && price.until > Date.now()) return price.label;
  try {
    price = { label: formatPrice(await stripe().prices.retrieve(env().STRIPE_PRICE_ID!)), until: Date.now() + 3_600_000 };
  } catch (error) {
    console.error("No se ha podido leer el precio en Stripe:", error instanceof Error ? error.message : error);
    price = { label: price?.label ?? null, until: Date.now() + 60_000 };
  }
  return price.label;
}
