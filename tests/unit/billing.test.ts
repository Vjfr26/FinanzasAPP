import { afterAll, expect, it, vi } from "vitest";
import { fakeStripe } from "../stripe";

vi.stubEnv("DATABASE_URL", "postgres://nadie@127.0.0.1:1/nada");
vi.stubEnv("BETTER_AUTH_SECRET", "x".repeat(40));
const stripe = fakeStripe();
afterAll(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
const { POST } = await import("@/app/api/stripe/webhook/route");
const { priceLabel } = await import("@/server/billing");

it("un aviso solo se acepta con la firma de Stripe", async () => {
  expect((await POST(stripe.webhook("invoice.paid", {}))).status).toBe(200);
  expect((await POST(stripe.webhook("invoice.paid", {}, "whsec_de_otro"))).status).toBe(400);
  const tampered = stripe.webhook("invoice.paid", {});
  const body = (await tampered.text()).replace("invoice.paid", "customer.subscription.updated");
  expect((await POST(new Request(tampered.url, { method: "POST", headers: tampered.headers, body }))).status).toBe(400);
  expect((await POST(new Request(tampered.url, { method: "POST", headers: { "content-length": "2" }, body: "{}" }))).status).toBe(400);
});

it("si la base de datos falla, se responde 500 para que Stripe lo repita", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  expect((await POST(stripe.webhook("customer.subscription.updated", { customer: "cus_ana" }))).status).toBe(500);
  expect(JSON.stringify(log.mock.calls)).not.toContain("cus_ana");
  log.mockRestore();
});

it("el precio se lee de Stripe", async () => {
  expect(await priceLabel()).toBe("4,99\u00a0€ al mes");
});
