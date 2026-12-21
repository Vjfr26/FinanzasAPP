import { describeError } from "@/lib/log";
import { billingEnabled, handleWebhook } from "@/server/billing";

const MAX_BODY = 1024 * 1024;

/** Avisos de Stripe. Si algo falla se responde 500 y Stripe lo repite durante varios días. */
export async function POST(request: Request) {
  if (!billingEnabled()) return new Response(null, { status: 404 });
  if (Number(request.headers.get("content-length") ?? MAX_BODY + 1) > MAX_BODY) return new Response(null, { status: 413 });
  try {
    const valid = await handleWebhook(await request.text(), request.headers.get("stripe-signature") ?? "");
    return new Response(null, { status: valid ? 200 : 400 });
  } catch (error) {
    console.error("Aviso de Stripe sin procesar:", describeError(error));
    return new Response(null, { status: 500 });
  }
}
