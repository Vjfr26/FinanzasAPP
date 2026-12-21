import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";

if (!process.env.DATABASE_URL && existsSync(".env")) process.loadEnvFile(".env");
// Base de datos propia (…_e2e): estas pruebas la vacían al empezar.
const database = new URL(process.env.DATABASE_URL ?? "postgres://localhost/finanzas");
if (!database.pathname.endsWith("_e2e")) database.pathname += "_e2e";
const url = "http://localhost:3100";
export const MAIL_URL = "http://localhost:3101";
export const MAIL_PORT = 3125;

/** Cada servidor usa su propia base de datos, que se crea vacía al empezar. */
const server = (name: string, address: string, extra: Record<string, string>) => {
  const own = new URL(database);
  own.pathname = own.pathname.replace(/_e2e$/, `${name}_e2e`);
  return {
    command: `node tests/e2e/prepare.mjs && npx next start -H 127.0.0.1 -p ${new URL(address).port}`,
    url: `${address}/api/health`,
    reuseExistingServer: false,
    env: { DATABASE_URL: own.href, APP_URL: address, BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET ?? "solo-para-pruebas-".repeat(3), SMTP_URL: "", STRIPE_SECRET_KEY: "", STRIPE_PRICE_ID: "", STRIPE_WEBHOOK_SECRET: "", ALLOW_SIGNUP: "true", ...extra },
  };
};

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  workers: 3,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"]],
  use: { baseURL: url, locale: "es-ES", timezoneId: "Europe/Lisbon", channel: process.env.PLAYWRIGHT_CHANNEL, trace: "retain-on-failure" },
  webServer: [server("", url, {}), server("_correo", MAIL_URL, { SMTP_URL: `smtp://127.0.0.1:${MAIL_PORT}` })],
});
