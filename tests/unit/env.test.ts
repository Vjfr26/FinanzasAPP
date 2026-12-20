import { afterEach, expect, it, vi } from "vitest";

const load = async (values: Record<string, string>) => {
  vi.resetModules();
  const base = { DATABASE_URL: "postgres://x", BETTER_AUTH_SECRET: "x".repeat(40), APP_URL: "https://finanzas.example", SMTP_URL: "smtps://correo", ALLOW_SIGNUP: "true", STRIPE_SECRET_KEY: "", STRIPE_PRICE_ID: "", STRIPE_WEBHOOK_SECRET: "", LEGAL_NAME: "", LEGAL_TAX_ID: "", LEGAL_ADDRESS: "", LEGAL_EMAIL: "", LEGAL_PHONE: "" };
  for (const [key, value] of Object.entries({ ...base, ...values })) vi.stubEnv(key, value);
  return (await import("@/lib/env")).env;
};
afterEach(() => vi.unstubAllEnvs());
const stripe = { STRIPE_SECRET_KEY: "sk_test_x", STRIPE_PRICE_ID: "price_x", STRIPE_WEBHOOK_SECRET: "whsec_x" };
const owner = { LEGAL_NAME: "Nombre", LEGAL_TAX_ID: "000000000", LEGAL_ADDRESS: "Calle", LEGAL_EMAIL: "hola@finanzas.example", LEGAL_PHONE: "+351 000" };

it("no deja cobrar en público sin identificar al responsable ni poder confirmar por correo", async () => {
  expect(await load({})).not.toThrow();
  expect(await load(stripe)).toThrow(/LEGAL_NAME[^]*LEGAL_PHONE/);
  expect(await load({ ...stripe, ...owner, SMTP_URL: "", ALLOW_SIGNUP: "false" })).toThrow(/SMTP_URL: falta; es obligatoria para cobrar/);
  expect(await load({ ...stripe, ...owner })).not.toThrow();
  expect(await load({ ...stripe, APP_URL: "http://localhost:3000" })).not.toThrow();
});
