import "server-only";
import { z } from "zod";
import { accountTypeEnum, currencyEnum, scopeEnum } from "@/db/schema";
import { isDay } from "@/lib/finance/dates";
import { parseMoney } from "@/lib/finance/money";

/** Piezas de validación compartidas por todos los formularios. */
const EXAMPLE = "Escribe un importe válido, por ejemplo 12,50.";

export const id = z.uuid("Elemento no válido.");
export const optionalId = z.union([z.literal("").transform(() => null), id]).nullish().transform((v) => v ?? null);
export const name = (max = 80) => z.string().trim().min(1, "Este campo es obligatorio.").max(max, `Máximo ${max} caracteres.`);
export const optionalText = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres.`).nullish().transform((v) => v || null);
export const day = z.string().refine(isDay, "Elige una fecha válida.");
export const optionalDay = z.union([z.literal("").transform(() => null), day]).nullish().transform((v) => v ?? null);
/** Importe con signo. */
export const money = z.string().transform((text, ctx) => {
  const cents = parseMoney(text);
  if (cents !== null) return cents;
  ctx.addIssue({ code: "custom", message: EXAMPLE });
  return z.NEVER;
});
export const positiveMoney = money.refine((cents) => cents > 0, "El importe debe ser mayor que 0.");
export const optionalMoney = z.union([z.literal("").transform(() => null), positiveMoney]).nullish().transform((v) => v ?? null);
export const color = z.string().regex(/^#[0-9a-f]{6}$/i, "Color no válido.");
export const currency = z.enum(currencyEnum.enumValues);
export const scope = z.enum(scopeEnum.enumValues);
export const accountType = z.enum(accountTypeEnum.enumValues);
export const checkbox = z.union([z.boolean(), z.literal("on").transform(() => true)]).optional().default(false);
export const integer = (min: number, max: number) =>
  z.coerce.number("Escribe un número.").int("Sin decimales.").min(min, `Mínimo ${min}.`).max(max, `Máximo ${max}.`);
export const timeZone = z.string().refine((value) => {
  try {
    new Intl.DateTimeFormat("es", { timeZone: value });
    return value.length > 0;
  } catch {
    return false;
  }
}, "Zona horaria no válida.");
