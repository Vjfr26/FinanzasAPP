import { eq } from "drizzle-orm";
import { afterAll, beforeEach, expect, it, vi } from "vitest";
import type { Context } from "@/server/context";
import { fakeStripe, stripeSubscription } from "../stripe";
import { prepareTestDatabase } from "./setup";

const ana: Context = { userId: "ana", baseCurrency: "EUR", timeZone: "Europe/Lisbon", today: "2026-12-20", onboarded: true };
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/server/context", () => ({ getContext: async () => ana }));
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
const { openBilling } = await import("@/server/actions/billing");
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
  stripe.state.down = false;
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
  const checkout = stripe.calls.find((c) => c.path === "/v1/checkout/sessions")!;
  expect(checkout.body.get("customer")).toBe("cus_ana");
  expect(checkout.body.get("line_items[0][price]")).toBe("price_prueba");
  expect(await state()).toBe("ended"); // abrir la página de pago no da acceso

  const notify = () => webhook(stripe.webhook("customer.subscription.updated", { customer: "cus_ana" }));
  stripe.state.subscriptions = [stripeSubscription("active")];
  expect((await notify()).status).toBe(200);
  expect(await state()).toBe("active");
  expect(await saveAccount(account)).toMatchObject({ ok: true });
  expect(await openBilling({})).toMatchObject({ data: "https://billing.stripe.com/p/session/1" }); // ya no ofrece pagar otra vez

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
