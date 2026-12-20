import { eq } from "drizzle-orm";
import { afterAll, expect, it, vi } from "vitest";
import { prepareTestDatabase } from "./setup";

// El límite de intentos solo se activa en producción: se prueba igual que se publica.
vi.stubEnv("NODE_ENV", "production");
vi.stubEnv("APP_URL", "http://localhost:3100");
vi.stubEnv("SMTP_URL", "");
vi.stubEnv("ALLOW_SIGNUP", "true");
afterAll(() => vi.unstubAllEnvs());

await prepareTestDatabase();
const { db } = await import("@/db");
const s = await import("@/db/schema");
const { auth } = await import("@/lib/auth");

const post = (path: string, body: object) =>
  auth().handler(
    new Request(`http://localhost:3100/api/auth${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3100", "X-Forwarded-For": "203.0.113.7" },
      body: JSON.stringify(body),
    }),
  );

it("alta, acceso y límite de intentos contra la base de datos real", async () => {
  const person = { email: "ana@example.test", password: "una frase larga de prueba" };
  expect((await post("/sign-up/email", { name: "Ana", ...person })).status).toBe(200);

  const [user] = await db().select().from(s.user).where(eq(s.user.email, person.email));
  expect(user.id).toMatch(/^[0-9a-f-]{36}$/);
  const [method] = await db().select().from(s.authAccount).where(eq(s.authAccount.userId, user.id));
  expect(method.password).toBeTruthy();
  expect(method.password).not.toContain(person.password);

  expect((await post("/sign-in/email", person)).status).toBe(200);
  expect((await post("/sign-in/email", { ...person, password: "incorrecta-123" })).status).toBe(401);
  let status = 0;
  for (let i = 0; i < 12 && status !== 429; i++) status = (await post("/sign-in/email", { ...person, password: "incorrecta-123" })).status;
  expect(status).toBe(429);
});
