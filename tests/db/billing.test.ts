import { eq } from "drizzle-orm";
import { afterAll, beforeEach, expect, it, vi } from "vitest";
import type { Context } from "@/server/context";
import { fakeStripe, stripeSubscription } from "../stripe";
import { prepareTestDatabase } from "./setup";

const ana: Context = { userId: "ana", baseCurrency: "EUR", timeZone: "Europe/Lisbon", today: "2026-12-20", onboarded: true };
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
const sendMail = vi.hoisted(() => vi.fn(async (..._: unknown[]) => {}));
vi.mock("@/lib/mail", async (original) => ({ ...(await original<typeof import("@/lib/mail")>()), sendMail }));
vi.mock("@/server/context", () => ({ getContext: async () => ana }));
vi.stubEnv("STRIPE_PORTAL_CONFIG_ID", "bpc_finanzas");
vi.stubEnv("LEGAL_NAME", "Responsable de Prueba");
vi.stubEnv("FREE_ACCOUNT_EMAILS", "dueno@example.test, Otra@example.test");
const stripe = fakeStripe();
afterAll(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

await prepareTestDatabase();
const { db } = await import("@/db");
const s = await import("@/db/schema");
const B = await import("@/server/billing");
const { openBilling, withdrawSubscription } = await import("@/server/actions/billing");
const { saveAccount } = await import("@/server/actions/accounts");
const { savePreferences, createToken } = await import("@/server/actions/settings");
const webhook = (await import("@/app/api/stripe/webhook/route")).POST;
const api = (await import("@/app/api/v1/invoices/route")).POST;

const account = { name: "Banco", type: "BANK", currency: "EUR", scope: "PERSONAL", initialBalance: "1", color: "#4f46e5" } as const;
const age = (days: number) => db().update(s.user).set({ createdAt: new Date(Date.now() - days * 86_400_000) }).where(eq(s.user.id, "ana"));
const state = async () => (await B.getPlan("ana")).state;

beforeEach(async () => {
  stripe.calls.length = 0;
  stripe.state.subscriptions = [];
  stripe.state.sessions = [];
  stripe.state.invoices = [];
  stripe.state.down = false;
  stripe.state.refunded = false;
  sendMail.mockClear();
  await db().delete(s.user);
  await db().insert(s.user).values({ id: "ana", name: "Ana", email: "ana@example.test", emailVerified: true });
  await db().insert(s.settings).values({ userId: "ana" });
});

it("al terminar la prueba no se puede escribir, pero sí configurar y pagar", async () => {
  expect(await saveAccount(account)).toMatchObject({ ok: true });
  const created = await createToken({ name: "Robot" });
  const send = () => {
    const body = JSON.stringify({ invoices: [{ provider: "MEO", number: "1", issueDate: "2026-12-01", amount: "10" }] });
    return api(new Request("http://localhost/api/v1/invoices", { method: "POST", headers: { Authorization: `Bearer ${created.ok && created.data}`, "content-length": String(body.length) }, body }));
  };
  expect((await send()).status).toBe(200);
  await age(31);
  expect(await saveAccount({ ...account, name: "Otro" })).toEqual({ ok: false, error: B.PLAN_ENDED });
  expect((await send()).status).toBe(402);
  expect(await savePreferences({ baseCurrency: "USD", timeZone: "Europe/Madrid" })).toMatchObject({ ok: true });
  expect(await openBilling({})).toMatchObject({ ok: true, data: "https://checkout.stripe.com/c/pay/cs_1" });
  expect(await db().select().from(s.accounts)).toHaveLength(1);
});

it("pagar activa, cancelar mantiene el acceso hasta el final y después lo corta", async () => {
  await age(31);
  await openBilling({});
  await openBilling({});
  expect(stripe.calls.filter((c) => c.path === "/v1/customers" && c.method === "POST")).toHaveLength(1);
  const checkout = stripe.calls.find((c) => c.method === "POST" && c.path === "/v1/checkout/sessions")!;
  expect(checkout.body.get("customer")).toBe("cus_ana");
  expect(checkout.body.get("line_items[0][price]")).toBe("price_prueba");
  expect(await state()).toBe("ended"); // abrir la página de pago no da acceso

  const notify = () => webhook(stripe.webhook("customer.subscription.updated", { customer: "cus_ana" }));
  stripe.state.subscriptions = [stripeSubscription("active")];
  expect((await notify()).status).toBe(200);
  expect(await state()).toBe("active");
  expect(await saveAccount(account)).toMatchObject({ ok: true });
  expect(await openBilling({})).toMatchObject({ data: "https://billing.stripe.com/p/session/1" }); // ya no ofrece pagar otra vez
  expect(stripe.calls.at(-1)!.body.get("configuration")).toBe("bpc_finanzas"); // el portal de este proyecto, no el de otro

  stripe.state.subscriptions = [stripeSubscription("active", { cancel_at: 1800000000 })];
  await notify();
  expect(await B.getPlan("ana")).toMatchObject({ state: "active", canceling: true, renewsOn: new Date(1800000000_000) });
  stripe.state.subscriptions = [stripeSubscription("canceled")];
  await notify();
  expect(await state()).toBe("ended");
});

it("un aviso de un cliente desconocido no cambia nada, y si Stripe falla no se pierde el estado", async () => {
  await openBilling({});
  stripe.state.subscriptions = [stripeSubscription("active")];
  await B.refreshPlan("ana");
  expect((await webhook(stripe.webhook("customer.subscription.deleted", { customer: "cus_de_otro" }))).status).toBe(200);
  expect(await state()).toBe("active");
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  stripe.state.down = true;
  expect((await webhook(stripe.webhook("customer.subscription.deleted", { customer: "cus_ana" }))).status).toBe(500);
  expect(await state()).toBe("active");
  log.mockRestore();
});

it("los correos exentos no pagan, pero solo si están verificados", async () => {
  await age(400);
  await db().update(s.user).set({ email: "otra@example.test" });
  expect(await state()).toBe("free");
  await db().update(s.user).set({ emailVerified: false });
  expect(await state()).toBe("ended");
});

it("cerrar la cuenta cancela en Stripe y, si no puede, lo dice", async () => {
  await B.closeBilling("ana"); // sin cliente no llama a Stripe
  expect(stripe.calls).toHaveLength(0);
  await openBilling({});
  await B.closeBilling("ana");
  expect(stripe.calls.at(-1)).toMatchObject({ method: "DELETE", path: "/v1/customers/cus_ana" });
  stripe.state.down = true;
  await expect(B.closeBilling("ana")).rejects.toThrow();
});

it("no se puede pagar dos veces: se reutiliza la página de pago abierta y se cierran las de otro precio", async () => {
  stripe.state.sessions = [
    { id: "cs_viejo", url: "https://checkout.stripe.com/viejo", metadata: { price: "price_antiguo" } },
    { id: "cs_abierto", url: "https://checkout.stripe.com/abierto", metadata: { price: "price_prueba" } },
  ];
  expect(await openBilling({})).toMatchObject({ data: "https://checkout.stripe.com/abierto" });
  const done = stripe.calls.filter((c) => c.method === "POST").map((c) => c.path);
  expect(done).toContain("/v1/checkout/sessions/cs_viejo/expire");
  expect(done).not.toContain("/v1/checkout/sessions");
});

it("la página de pago avisa de la obligación de pagar y del desistimiento, y marca el proyecto", async () => {
  await openBilling({});
  const { body } = stripe.calls.find((c) => c.method === "POST" && c.path === "/v1/checkout/sessions")!;
  expect(body.get("custom_text[submit][message]")).toMatch(/te obligas a pagar[^]*14 días para desistir/);
  expect(body.get("custom_text[submit][message]")!.length).toBeLessThan(1200);
  expect(body.get("subscription_data[metadata][proyecto]")).toBe("finanzas");
  expect(body.get("allowed_payment_method_types[0]")).toBe("card");
});

const subscribe = async (extra: object = {}) => {
  await openBilling({});
  stripe.state.subscriptions = [stripeSubscription("active", extra)];
  stripe.state.invoices = [{ id: "in_1", payments: { data: [{ status: "paid", payment: { type: "payment_intent", payment_intent: "pi_1" } }, { status: "canceled", payment: { type: "payment_intent", payment_intent: "pi_fallido" } }] } }];
  await B.refreshPlan("ana");
};

it("al contratar llega una sola confirmación por escrito, aunque Stripe repita el aviso", async () => {
  await subscribe();
  await webhook(stripe.webhook("checkout.session.completed", { customer: "cus_ana" }));
  await webhook(stripe.webhook("customer.subscription.updated", { customer: "cus_ana" }));
  expect(sendMail).toHaveBeenCalledTimes(1);
  const [to, subject, , , { lines }] = sendMail.mock.calls[0] as unknown as [string, string, string, object, { lines: string[] }];
  expect([to, subject]).toEqual(["ana@example.test", "Tu suscripción está activa"]);
  expect(lines.join("\n")).toMatch(/4,99\s€ al mes[^]*Desistir: hasta el[^]*Responsable de Prueba[^]*\/legal\/terminos/);
});

it("desistir devuelve lo pagado, cancela al momento, acusa recibo y no se puede repetir", async () => {
  await age(31);
  await subscribe();
  expect((await B.getPlan("ana")).withdrawUntil).not.toBeNull();
  sendMail.mockClear();
  stripe.calls.length = 0;
  expect(await withdrawSubscription({})).toMatchObject({ ok: true });
  const changes = stripe.calls.filter((c) => c.method !== "GET");
  expect(changes.map((c) => `${c.method} ${c.path}`)).toEqual(["POST /v1/refunds", "DELETE /v1/subscriptions/sub_1"]);
  expect(changes[0]).toMatchObject({ idempotencyKey: "finanzas-desistir-pi_1" });
  expect(changes[0].body.get("payment_intent")).toBe("pi_1");
  expect(changes[0].body.get("amount")).toBeNull(); // sin importe: se devuelve todo
  expect(await state()).toBe("ended");
  expect((await db().select().from(s.subscriptions))[0].withdrawnAt).toBeInstanceOf(Date);
  expect(sendMail).toHaveBeenCalledTimes(1);
  expect(sendMail.mock.calls[0][1]).toBe("Hemos recibido tu desistimiento");
  expect(await withdrawSubscription({})).toMatchObject({ ok: false });
  expect(stripe.calls.filter((c) => c.path === "/v1/refunds")).toHaveLength(1);
});

it("si se devolvió pero no se canceló, al repetir termina sin devolver otra vez", async () => {
  await subscribe();
  stripe.state.refunded = true;
  expect(await withdrawSubscription({})).toMatchObject({ ok: true });
  expect(stripe.calls.at(-1)!.path).toBe("/v1/subscriptions");
  expect((await B.getPlan("ana")).withdrawUntil).toBeNull();
});

it("pasado el plazo, o sin suscripción, no se devuelve nada", async () => {
  expect(await withdrawSubscription({})).toMatchObject({ ok: false, error: expect.stringContaining("14 días") });
  await subscribe({ start_date: Math.floor(Date.now() / 1000) - 16 * 86_400 });
  expect((await B.getPlan("ana")).withdrawUntil).toBeNull();
  expect(await withdrawSubscription({})).toMatchObject({ ok: false });
  expect(stripe.calls.some((c) => c.path === "/v1/refunds" || c.method === "DELETE")).toBe(false);
});
