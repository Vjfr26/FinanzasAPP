import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { apiTokens } from "@/db/schema";
import { sha256, withinLimit } from "@/lib/limits";
import { toFailure } from "@/server/action";
import { canWrite, PLAN_ENDED } from "@/server/billing";
import { currency, day, name, optionalDay, positiveMoney } from "@/server/fields";
import { assertPdf, upsertInvoices } from "@/server/invoices";

const MAX_BODY = 10 * 1024 * 1024;
const body = z.object({
  invoices: z
    .array(
      z.object({
        provider: name(),
        number: name(60),
        issueDate: day,
        dueDate: optionalDay,
        /** Texto para no perder céntimos: "45,30" */
        amount: positiveMoney,
        currency: currency.default("EUR"),
        status: z.enum(["PENDING", "PAID"]).default("PENDING"),
        pdfBase64: z.base64().optional(),
      }),
    )
    .min(1)
    .max(200),
});

const fail = (status: number, error: string) => Response.json({ error }, { status });

/** Entrada de facturas desde un programa propio. Autenticación: "Authorization: Bearer fin_…". */
export async function POST(request: Request) {
  const token = /^Bearer (fin_[\w-]{43})$/.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!token) return fail(401, "Falta una clave de API válida.");
  const [owner] = await db().update(apiTokens).set({ lastUsedAt: sql`now()` }).where(eq(apiTokens.hash, sha256(token))).returning({ id: apiTokens.id, userId: apiTokens.userId });
  if (!owner) return fail(401, "Falta una clave de API válida.");
  if (!(await withinLimit(`api:${owner.id}`, 60, 60))) return fail(429, "Demasiadas peticiones. Espera un minuto.");

  if (Number(request.headers.get("content-length") ?? MAX_BODY + 1) > MAX_BODY) return fail(413, "Envío demasiado grande (máximo 10 MB).");
  const text = await request.text();
  if (text.length > MAX_BODY) return fail(413, "Envío demasiado grande (máximo 10 MB).");
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return fail(400, "El contenido no es JSON válido.");
  }
  const parsed = body.safeParse(json);
  if (!parsed.success) {
    return Response.json({ error: "Datos no válidos.", issues: parsed.error.issues.slice(0, 20).map((i) => ({ path: i.path.join("."), message: i.message })) }, { status: 422 });
  }
  try {
    if (!(await canWrite(owner.userId))) return fail(402, PLAN_ENDED);
    const result = await upsertInvoices(
      owner.userId,
      parsed.data.invoices.map(({ amount, pdfBase64, ...invoice }) => {
        const file = pdfBase64 ? Buffer.from(pdfBase64, "base64") : null;
        if (file) assertPdf(file);
        return { ...invoice, amountCents: amount, file };
      }),
    );
    return Response.json(result);
  } catch (error) {
    const failure = toFailure(error);
    return fail(failure.fields ? 422 : 500, failure.error);
  }
}
