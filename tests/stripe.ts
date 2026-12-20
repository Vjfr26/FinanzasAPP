import Stripe from "stripe";
import { vi } from "vitest";

/** Stripe simulado: responde en lugar de api.stripe.com y guarda lo que se le pide. Las firmas son las reales. */
export function fakeStripe() {
  const calls: { method: string; path: string; body: URLSearchParams; idempotencyKey: string | null }[] = [];
  const state = { subscriptions: [] as object[], sessions: [] as object[], invoices: [] as object[], down: false, refunded: false };
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_simulada");
  vi.stubEnv("STRIPE_PRICE_ID", "price_prueba");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_simulado");
  vi.stubGlobal("fetch", async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input));
    if (url.host !== "api.stripe.com") throw new Error(`Petición inesperada a ${url.host}`);
    const method = init?.method ?? "GET";
    calls.push({ method, path: url.pathname, body: new URLSearchParams(String(init?.body ?? "")), idempotencyKey: new Headers(init?.headers).get("idempotency-key") });
    if (state.down) return Response.json({ error: { type: "api_error", message: "caído" } }, { status: 500 });
    const reply: Record<string, object> = {
      "POST /v1/customers": { id: "cus_ana", object: "customer" },
      "GET /v1/subscriptions": { object: "list", data: state.subscriptions, has_more: false },
      "GET /v1/checkout/sessions": { object: "list", data: state.sessions, has_more: false },
      "POST /v1/checkout/sessions/cs_viejo/expire": { id: "cs_viejo", status: "expired" },
      "GET /v1/invoices": { object: "list", data: state.invoices, has_more: false },
      "POST /v1/refunds": { id: "re_1", status: "succeeded" },
      "DELETE /v1/subscriptions/sub_1": { id: "sub_1", status: "canceled" },
      "POST /v1/checkout/sessions": { id: "cs_1", url: "https://checkout.stripe.com/c/pay/cs_1" },
      "POST /v1/billing_portal/sessions": { id: "bps_1", url: "https://billing.stripe.com/p/session/1" },
      "DELETE /v1/customers/cus_ana": { id: "cus_ana", deleted: true },
      "GET /v1/prices/price_prueba": { id: "price_prueba", unit_amount: 499, currency: "eur", recurring: { interval: "month", interval_count: 1 } },
    };
    if (url.pathname === "/v1/refunds" && state.refunded) return Response.json({ error: { type: "invalid_request_error", code: "charge_already_refunded", message: "ya devuelto" } }, { status: 400 });
    if (method === "DELETE" && url.pathname === "/v1/subscriptions/sub_1") state.subscriptions = state.subscriptions.map((s) => ({ ...s, status: "canceled" }));
    const body = reply[`${method} ${url.pathname}`];
    return body ? Response.json(body) : Response.json({ error: { type: "invalid_request_error", code: "resource_missing", message: "no existe" } }, { status: 404 });
  });
  const webhook = (type: string, object: object, secret = "whsec_simulado") => {
    const payload = JSON.stringify({ id: "evt_1", object: "event", type, data: { object } });
    const signature = new Stripe("sk_test_simulada").webhooks.generateTestHeaderString({ payload, secret });
    return new Request("http://localhost:3100/api/stripe/webhook", { method: "POST", headers: { "stripe-signature": signature, "content-length": String(payload.length) }, body: payload });
  };
  return { calls, state, webhook };
}

export const stripeSubscription = (status: string, extra: object = {}) => ({ id: "sub_1", object: "subscription", status, cancel_at_period_end: false, cancel_at: null, start_date: Math.floor(Date.now() / 1000), items: { data: [{ current_period_end: 1800000000 }] }, ...extra });
