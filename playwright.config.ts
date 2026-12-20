import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";

if (!process.env.DATABASE_URL && existsSync(".env")) process.loadEnvFile(".env");
// Base de datos propia (…_e2e): estas pruebas la vacían al empezar.
const database = new URL(process.env.DATABASE_URL ?? "postgres://localhost/finanzas");
if (!database.pathname.endsWith("_e2e")) database.pathname += "_e2e";
const url = "http://localhost:3100";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  workers: 3,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"]],
  use: { baseURL: url, locale: "es-ES", timezoneId: "Europe/Lisbon", channel: process.env.PLAYWRIGHT_CHANNEL, trace: "retain-on-failure" },
  webServer: {
    command: "node tests/e2e/prepare.mjs && npx next start -H 127.0.0.1 -p 3100",
    url: `${url}/api/health`,
    reuseExistingServer: false,
    env: { DATABASE_URL: database.href, APP_URL: url, BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET ?? "solo-para-pruebas-".repeat(3), SMTP_URL: "", ALLOW_SIGNUP: "true" },
  },
});
