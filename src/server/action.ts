import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { databaseError, describeError } from "@/lib/log";
import { canWrite, PLAN_ENDED } from "./billing";
import { getContext, type Context } from "./context";

z.config(z.locales.es());

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; fields?: Record<string, string> };

/** Error con un mensaje pensado para mostrarse a la persona. */
export class UserError extends Error {
  constructor(message: string, readonly field?: string) {
    super(message);
  }
}

const DUPLICATES: Record<string, string> = {
  categories_name: "Ya tienes una categoría con ese nombre.",
  budgets_one_per_category: "Esa categoría ya tiene un presupuesto para ese periodo.",
  invoices_number: "Ya tienes registrada esa factura de ese proveedor.",
};

export function toFailure(error: unknown): Extract<ActionResult, { ok: false }> {
  if (error instanceof UserError) {
    return { ok: false, error: error.message, fields: error.field ? { [error.field]: error.message } : undefined };
  }
  const pg = databaseError(error);
  if (pg?.code === "23505") return { ok: false, error: DUPLICATES[pg.constraint ?? ""] ?? "Eso ya existe." };
  if (pg?.code === "23503") return { ok: false, error: "Ese elemento ya no existe o todavía se está usando." };
  const id = crypto.randomUUID().slice(0, 8);
  console.error(`[${id}]`, describeError(error));
  return { ok: false, error: `Algo ha fallado y no se ha guardado nada. Código: ${id}` };
}

/**
 * Envuelve una operación: exige sesión, valida la entrada y traduce los errores.
 * `readOnlyPlan`: también se permite cuando la prueba o la suscripción ha terminado.
 */
export function action<S extends z.ZodType, T>(schema: S, run: (input: z.output<S>, ctx: Context) => Promise<T>, options: { readOnlyPlan?: boolean } = {}) {
  return async (input: z.input<S>): Promise<ActionResult<T>> => {
    const ctx = await getContext();
    if (!ctx) return { ok: false, error: "Tu sesión ha caducado. Vuelve a iniciar sesión." };
    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[issue.path.join(".")] ??= issue.message;
      return { ok: false, error: Object.values(fields)[0], fields };
    }
    try {
      if (!options.readOnlyPlan && !(await canWrite(ctx.userId))) return { ok: false, error: PLAN_ENDED };
      const data = await run(parsed.data, ctx);
      revalidatePath("/", "layout");
      return { ok: true, data };
    } catch (error) {
      return toFailure(error);
    }
  };
}
