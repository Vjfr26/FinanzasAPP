import "server-only";
import { z } from "zod";

const optional = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined);

const schema = z
  .object({
    DATABASE_URL: z.string().min(1, 'falta; ejecuta "npm run setup"'),
    BETTER_AUTH_SECRET: z.string().min(32, "debe tener al menos 32 caracteres"),
    APP_URL: z.url().default("http://localhost:3000"),
    SMTP_URL: optional,
    MAIL_FROM: z.string().default("FinanzasAPP <no-responder@localhost>"),
    ALLOW_SIGNUP: z.enum(["true", "false"]).default("true").transform((value) => value === "true"),
    TRUSTED_PROXIES: z
      .string()
      .default("")
      .transform((value) => value.split(",").map((item) => item.trim()).filter(Boolean)),
    GOOGLE_CLIENT_ID: optional,
    GOOGLE_CLIENT_SECRET: optional,
    STRIPE_SECRET_KEY: optional,
    STRIPE_PRICE_ID: optional,
    STRIPE_WEBHOOK_SECRET: optional,
    STRIPE_PORTAL_CONFIG_ID: optional,
    TRIAL_DAYS: z.preprocess((value) => value || undefined, z.coerce.number().int().min(0).max(365).default(30)),
    FREE_ACCOUNT_EMAILS: z
      .string()
      .default("")
      .transform((value) => value.toLowerCase().split(",").map((item) => item.trim()).filter(Boolean)),
    LEGAL_NAME: optional,
    LEGAL_TAX_ID: optional,
    LEGAL_ADDRESS: optional,
    LEGAL_EMAIL: optional,
    LEGAL_PHONE: optional,
  })
  .superRefine((value, ctx) => {
    const local = ["localhost", "127.0.0.1"].includes(new URL(value.APP_URL).hostname);
    if (!local && !value.APP_URL.startsWith("https://")) {
      ctx.addIssue({ code: "custom", path: ["APP_URL"], message: "fuera de este equipo debe usar https://" });
    }
    const stripe = ["STRIPE_SECRET_KEY", "STRIPE_PRICE_ID", "STRIPE_WEBHOOK_SECRET"] as const;
    if (stripe.some((key) => value[key])) {
      for (const key of stripe) if (!value[key]) ctx.addIssue({ code: "custom", path: [key], message: "falta; para cobrar hacen falta las tres claves de Stripe" });
      // La ley exige identificarse ante el consumidor y confirmarle por escrito el contrato y el desistimiento.
      const identity = ["LEGAL_NAME", "LEGAL_TAX_ID", "LEGAL_ADDRESS", "LEGAL_EMAIL", "LEGAL_PHONE"] as const;
      if (!local) for (const key of [...identity, "SMTP_URL"] as const) if (!value[key]) ctx.addIssue({ code: "custom", path: [key], message: "falta; es obligatoria para cobrar a consumidores" });
    }
    // Con registro abierto al público, sin correo nadie podría verificar su cuenta ni recuperarla.
    if (!local && value.ALLOW_SIGNUP && !value.SMTP_URL) {
      ctx.addIssue({ code: "custom", path: ["SMTP_URL"], message: "es obligatoria si el registro está abierto" });
    }
  });

export type Env = z.infer<typeof schema>;
let cached: Env | undefined;

export function env(): Env {
  if (cached) return cached;
  const result = schema.safeParse(process.env);
  if (!result.success) {
    const detail = result.error.issues.map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`).join("\n");
    throw new Error(`Configuración incompleta:\n${detail}`);
  }
  return (cached = result.data);
}
