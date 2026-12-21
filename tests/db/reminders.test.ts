import { eq } from "drizzle-orm";
import { afterAll, beforeEach, expect, it, vi } from "vitest";
import { startSmtp } from "../smtp";
import { prepareTestDatabase } from "./setup";

const smtp = await startSmtp();
vi.stubEnv("SMTP_URL", smtp.url);
afterAll(async () => {
  vi.unstubAllEnvs();
  await smtp.close();
});
await prepareTestDatabase();
const { db } = await import("@/db");
const s = await import("@/db/schema");
const { sendDueReminders } = await import("@/server/reminders");

const at = (time: string) => new Date(`${time}:00Z`);
const invoice = (userId: string, provider: string, dueDate: string, extra: object = {}) => ({ userId, provider, number: `${provider}-1`, issueDate: "2026-12-01", dueDate, amountCents: 4530, currency: "EUR" as const, ...extra });

beforeEach(async () => {
  smtp.mails.length = 0;
  smtp.state.reject = false;
  await db().delete(s.user);
  await db().insert(s.user).values(["ana", "luis", "eva", "leo"].map((id) => ({ id, name: id, email: `${id}@example.test`, emailVerified: id !== "leo" })));
  await db().insert(s.settings).values([
    { userId: "ana", emailReminders: true, onboardedAt: new Date() },
    { userId: "luis", emailReminders: false, onboardedAt: new Date() },
    { userId: "eva", emailReminders: true, onboardedAt: new Date(), timeZone: "America/Mexico_City" },
    { userId: "leo", emailReminders: true, onboardedAt: new Date() },
  ]);
  await db().insert(s.invoices).values(["ana", "luis", "leo"].map((id) => invoice(id, `MEO de ${id}`, "2026-12-23")));
});

it("avisa solo a quien lo pidió, con sus datos, una vez al día y a una hora razonable", async () => {
  expect(await sendDueReminders(at("2026-12-20T06:00"))).toBe(0);
  expect(await sendDueReminders(at("2026-12-20T09:00"))).toBe(1);
  expect(await sendDueReminders(at("2026-12-20T15:00"))).toBe(0);
  expect(smtp.mails.map((m) => m.to)).toEqual(["ana@example.test"]);
  expect(smtp.mails[0].text).toContain("MEO de ana: 45,30");
  expect(smtp.mails[0].text).not.toContain("luis");

  expect(await sendDueReminders(at("2026-12-21T09:00"))).toBe(0); // ni a 2 días ni a 1
  expect(await sendDueReminders(at("2026-12-23T09:00"))).toBe(1);
  await db().update(s.invoices).set({ status: "PAID" }).where(eq(s.invoices.userId, "ana"));
  expect(await sendDueReminders(at("2026-12-24T09:00"))).toBe(0);
});

it("respeta la zona horaria y no repite con dos instancias a la vez", async () => {
  await db().insert(s.invoices).values(invoice("eva", "CFE", "2026-12-23"));
  const both = await Promise.all([sendDueReminders(at("2026-12-20T13:00")), sendDueReminders(at("2026-12-20T13:00"))]);
  expect(both[0] + both[1]).toBe(1); // en México son las 7:00
  expect(await sendDueReminders(at("2026-12-20T14:30"))).toBe(1);
  expect(smtp.mails.map((m) => m.to).sort()).toEqual(["ana@example.test", "eva@example.test"]);
});

it("si el correo falla, lo reintenta más tarde", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  smtp.state.reject = true;
  expect(await sendDueReminders(at("2026-12-20T09:00"))).toBe(0);
  smtp.state.reject = false;
  expect(await sendDueReminders(at("2026-12-20T09:30"))).toBe(1);
  log.mockRestore();
});
