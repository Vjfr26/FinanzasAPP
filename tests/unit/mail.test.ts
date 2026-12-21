import { afterAll, expect, it, vi } from "vitest";
import { linkIn, startSmtp } from "../smtp";

const smtp = await startSmtp();
vi.stubEnv("DATABASE_URL", "postgres://nadie@127.0.0.1:1/nada");
vi.stubEnv("BETTER_AUTH_SECRET", "x".repeat(40));
vi.stubEnv("SMTP_URL", smtp.url);
afterAll(async () => {
  vi.unstubAllEnvs();
  await smtp.close();
});
const { sendMail } = await import("@/lib/mail");
const { worthWriting } = await import("@/server/reminders");

it("el correo llega con su enlace, en texto y en HTML, y sin código inyectado", async () => {
  await sendMail("ana@example.test", "Confirma tu correo", "Solo falta un paso, señora Núñez.", { label: "Confirmar", url: "http://localhost:3100/x?a=1&b=2" }, { lines: ["<script>alert(1)</script>: 45,30 €"] });
  const [mail] = smtp.mails;
  expect(mail).toMatchObject({ to: "ana@example.test", subject: "Confirma tu correo" });
  expect(linkIn(mail)).toBe("http://localhost:3100/x?a=1&b=2");
  expect(mail.text).toContain("señora Núñez");
  expect(mail.text).toContain("45,30 €");
  expect(mail.html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  expect(mail.html).not.toContain("<script>");
  expect(mail.html).toContain('href="http://localhost:3100/x?a=1&amp;b=2"');
});

it("solo se escribe 3 días antes, el mismo día y al día siguiente de vencer", () => {
  const on = (date: string) => worthWriting([{ date }], "2026-12-20");
  expect(["2026-12-23", "2026-12-20", "2026-12-19"].map(on)).toEqual([true, true, true]);
  expect(["2026-12-22", "2026-12-21", "2026-12-18", "2026-12-24"].map(on)).toEqual([false, false, false, false]);
  expect(worthWriting([], "2026-12-20")).toBe(false);
});
