import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { lt } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { env } from "./env";
import { closeBilling } from "@/server/billing";
import { sha256, withinLimit } from "./limits";
import { mailAvailable, mailEnabled, sendMail } from "./mail";

const DAY = 60 * 60 * 24;

function createAuth() {
  const config = env();
  const appUrl = new URL(config.APP_URL);
  const isLocal = ["localhost", "127.0.0.1"].includes(appUrl.hostname);

  return betterAuth({
    appName: "FinanzasAPP",
    baseURL: config.APP_URL,
    secret: config.BETTER_AUTH_SECRET,
    trustedOrigins: isLocal ? [`http://localhost:${appUrl.port}`, `http://127.0.0.1:${appUrl.port}`] : [],
    telemetry: { enabled: false },
    database: drizzleAdapter(db(), { provider: "pg", schema: { ...schema, account: schema.authAccount } }),
    session: { expiresIn: 14 * DAY, updateAge: DAY },
    emailAndPassword: {
      enabled: true,
      disableSignUp: !config.ALLOW_SIGNUP,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      requireEmailVerification: mailEnabled(),
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 60 * 60,
      ...(mailAvailable()
        ? {
            sendResetPassword: async ({ user, url }: { user: { email: string }; url: string }) =>
              sendMail(user.email, "Restablece tu contraseña", "Has pedido cambiar tu contraseña. El enlace caduca en 1 hora.", { label: "Elegir contraseña nueva", url }),
          }
        : {}),
      // Quien se registra con un correo ya usado ve lo mismo que los demás; el aviso llega al dueño del correo.
      onExistingUserSignUp: async ({ user }) =>
        sendMail(user.email, "Ya tienes una cuenta", "Alguien ha intentado registrarse con tu correo. Si eras tú, inicia sesión o recupera tu contraseña.", {
          label: "Iniciar sesión",
          url: `${config.APP_URL}/auth/login`,
        }),
    },
    emailVerification: {
      sendOnSignUp: mailEnabled(),
      sendOnSignIn: mailEnabled(),
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) =>
        sendMail(user.email, "Confirma tu correo", "Solo falta confirmar que este correo es tuyo para empezar a usar FinanzasAPP.", { label: "Confirmar correo", url }),
    },
    socialProviders:
      config.GOOGLE_CLIENT_ID && config.GOOGLE_CLIENT_SECRET
        ? { google: { clientId: config.GOOGLE_CLIENT_ID, clientSecret: config.GOOGLE_CLIENT_SECRET, disableSignUp: !config.ALLOW_SIGNUP, prompt: "select_account", mapProfileToUser: () => ({ image: undefined }) } } // no guardamos la foto: no se usa
        : {},
    account: { encryptOAuthTokens: true },
    // Cada acceso nuevo limpia las sesiones caducadas: la IP y el navegador no se guardan más de lo prometido.
    databaseHooks: { session: { create: { after: async () => void (await db().delete(schema.session).where(lt(schema.session.expiresAt, new Date()))) } } },
    user: {
      deleteUser: {
        enabled: true,
        // Nunca se borra una cuenta dejando sus cobros en marcha.
        beforeDelete: async ({ id }) => {
          await closeBilling(id).catch((error) => {
            console.error("No se ha podido cerrar la suscripción:", error instanceof Error ? error.message : error);
            throw new APIError("SERVICE_UNAVAILABLE", { code: "BILLING_UNAVAILABLE", message: "No se ha podido cancelar la suscripción." });
          });
        },
      },
    },
    rateLimit: {
      enabled: process.env.NODE_ENV === "production",
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 10 },
        "/sign-up/email": { window: 600, max: 10 },
        "/request-password-reset": { window: 600, max: 5 },
        "/two-factor/*": { window: 60, max: 10 },
      },
    },
    advanced: {
      cookiePrefix: "finanzas",
      // Sin fijarlo, la librería apaga esta protección si el servidor tiene una variable TEST.
      disableOriginCheck: false,
      database: { generateId: "uuid" },
      ipAddress: { trustedProxies: config.TRUSTED_PROXIES },
    },
    hooks: {
      // Límite por correo: frena a quien prueba contraseñas desde muchas IP distintas.
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-in/email" && ctx.path !== "/request-password-reset") return;
        const email = String(ctx.body?.email ?? "").trim().toLowerCase();
        const [max, minutes] = ctx.path === "/sign-in/email" ? [15, 15] : [5, 60];
        if (email && !(await withinLimit(`${ctx.path}:${sha256(email)}`, max, minutes * 60))) {
          throw new APIError("TOO_MANY_REQUESTS", { message: "Demasiados intentos. Espera unos minutos." });
        }
      }),
    },
    plugins: [twoFactor({ issuer: "FinanzasAPP" }), nextCookies()], // nextCookies debe ir el último
  });
}

const globalForAuth = globalThis as unknown as { finanzasAuth?: ReturnType<typeof createAuth> };
export const auth = () => (globalForAuth.finanzasAuth ??= createAuth());
