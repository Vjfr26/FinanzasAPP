import { eq } from "drizzle-orm";
import { afterAll, expect, it, vi } from "vitest";
import { prepareTestDatabase } from "./setup";

// El límite de intentos solo se activa en producción: se prueba igual que se publica.
vi.stubEnv("NODE_ENV", "production");
vi.stubEnv("APP_URL", "http://localhost:3100");
vi.stubEnv("SMTP_URL", "");
vi.stubEnv("ALLOW_SIGNUP", "true");
vi.stubEnv("GOOGLE_CLIENT_ID", "cliente-de-prueba");
vi.stubEnv("GOOGLE_CLIENT_SECRET", "secreto-de-prueba");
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

it("entrar con Google lleva a Google y vuelve a esta app, sin enviar el secreto", async () => {
  const response = await post("/sign-in/social", { provider: "google", callbackURL: "/overview" });
  const url = new URL((await response.json()).url);
  expect(url.host).toBe("accounts.google.com");
  expect(url.searchParams.get("redirect_uri")).toBe("http://localhost:3100/api/auth/callback/google");
  expect(url.searchParams.get("client_id")).toBe("cliente-de-prueba");
  expect(url.searchParams.get("state")).toBeTruthy();
  expect(url.href).not.toContain("secreto-de-prueba");
  // Tras entrar, nunca se puede acabar en otra web.
  expect((await post("/sign-in/social", { provider: "google", callbackURL: "https://malo.example" })).status).toBe(403);
});

it("rechaza las peticiones con sesión que llegan desde otra web", async () => {
  const signOut = (origin: string) =>
    auth().handler(
      new Request("http://localhost:3100/api/auth/sign-out", {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: origin, Cookie: "finanzas.session_token=x", "X-Forwarded-For": "203.0.113.8" },
        body: "{}",
      }),
    );
  expect((await signOut("https://malo.example")).status).toBe(403);
  expect((await signOut("http://localhost:3100")).status).toBe(200);
});

/** Recorre el acceso con Google completo. Solo se simula la respuesta de Google a la petición del servidor. */
async function withGoogle(profile: { sub: string; email: string; email_verified: boolean; name: string }, ip: string) {
  const start = await auth().handler(
    new Request("http://localhost:3100/api/auth/sign-in/social", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3100", "X-Forwarded-For": ip },
      body: JSON.stringify({ provider: "google", callbackURL: "/overview", newUserCallbackURL: "/bienvenida", errorCallbackURL: "/auth/login" }),
    }),
  );
  const google = new URL((await start.json()).url);
  const cookies = start.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const claims = { iss: "https://accounts.google.com", aud: "cliente-de-prueba", iat: now, exp: now + 3600, nonce: google.searchParams.get("nonce") ?? undefined, picture: "https://lh3.googleusercontent.com/foto", ...profile };
  vi.stubGlobal("fetch", async (input: string | URL | Request) => {
    const url = new URL(String(input instanceof Request ? input.url : input));
    if (url.href !== "https://oauth2.googleapis.com/token") throw new Error(`Petición inesperada a ${url.href}`);
    return Response.json({ access_token: "ficha-de-google", expires_in: 3600, token_type: "Bearer", scope: "openid email profile", id_token: `${part({ alg: "RS256", typ: "JWT" })}.${part(claims)}.firma` });
  });
  try {
    const back = new URL(google.searchParams.get("redirect_uri")!);
    back.searchParams.set("code", "codigo");
    back.searchParams.set("state", google.searchParams.get("state")!);
    const response = await auth().handler(new Request(back, { headers: { Cookie: cookies, "X-Forwarded-For": ip } }));
    return { to: response.headers.get("location")!, session: response.headers.getSetCookie().find((c) => c.includes("session_token=") && !c.includes("Max-Age=0")) };
  } finally {
    vi.unstubAllGlobals();
  }
}

it("registrarse con Google crea la cuenta confirmada y la segunda vez entra en la misma", async () => {
  const profile = { sub: "google-1", email: "Eva@example.test", email_verified: true, name: "Eva" };
  const first = await withGoogle(profile, "203.0.113.20");
  expect(first.to).toBe("/bienvenida");
  expect(first.session).toBeTruthy();
  const second = await withGoogle(profile, "203.0.113.21");
  expect(second.to).toBe("/overview");
  expect(second.session).toBeTruthy();

  const people = await db().select().from(s.user).where(eq(s.user.email, "eva@example.test"));
  expect(people).toHaveLength(1);
  expect(people[0]).toMatchObject({ name: "Eva", emailVerified: true, image: null });
  const methods = await db().select().from(s.authAccount).where(eq(s.authAccount.userId, people[0].id));
  expect(methods).toHaveLength(1);
  expect(methods[0].accessToken).not.toBe("ficha-de-google"); // se guarda cifrada
});

it("Google entra en la cuenta que ya existía con ese correo, pero solo si estaba confirmado", async () => {
  const [ana] = await db().select().from(s.user).where(eq(s.user.email, "ana@example.test"));
  const profile = { sub: "google-ana", email: "ana@example.test", email_verified: true, name: "Ana" };
  // Alguien pudo registrar el correo de Ana sin ser suyo: no se le entrega la cuenta a nadie.
  const refused = await withGoogle(profile, "203.0.113.22");
  expect(refused.to).toBe("/auth/login?error=account_not_linked");
  expect(refused.session).toBeUndefined();
  await db().update(s.user).set({ emailVerified: true }).where(eq(s.user.id, ana.id));
  expect((await withGoogle(profile, "203.0.113.23")).to).toBe("/overview");
  const methods = await db().select({ provider: s.authAccount.providerId }).from(s.authAccount).where(eq(s.authAccount.userId, ana.id));
  expect(methods.map((m) => m.provider).sort()).toEqual(["credential", "google"]);
});

it("un acceso nuevo borra las sesiones caducadas", async () => {
  const [ana] = await db().select().from(s.user).where(eq(s.user.email, "ana@example.test"));
  await db().insert(s.session).values({ userId: ana.id, token: "caducada", expiresAt: new Date(Date.now() - 1000), ipAddress: "203.0.113.99" });
  await withGoogle({ sub: "google-ana", email: "ana@example.test", email_verified: true, name: "Ana" }, "203.0.113.24");
  expect(await db().select().from(s.session).where(eq(s.session.token, "caducada"))).toHaveLength(0);
});
