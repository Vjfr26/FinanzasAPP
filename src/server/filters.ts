import { z } from "zod";
import { isDay } from "@/lib/finance/dates";
import type { TransactionFilters } from "./queries";

const day = z.string().refine(isDay).optional().catch(undefined);
const schema = z.object({
  tipo: z.enum(["ingresos", "gastos", "transferencias"]).optional().catch(undefined),
  cuenta: z.uuid().optional().catch(undefined),
  categoria: z.union([z.literal("ninguna"), z.uuid()]).optional().catch(undefined),
  q: z.string().trim().max(100).optional().catch(undefined),
  desde: day,
  hasta: day,
  pagina: z.coerce.number().int().min(1).max(100_000).default(1).catch(1),
});

const TYPES = { ingresos: "INCOME", gastos: "EXPENSE", transferencias: "TRANSFER" } as const;

/** Traduce los filtros de la dirección web. Un valor manipulado se ignora, no rompe la página. */
export function readFilters(params: Record<string, string | string[] | undefined>): { filters: TransactionFilters; page: number } {
  const value = schema.parse(Object.fromEntries(Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])));
  return {
    page: value.pagina,
    filters: {
      type: value.tipo && TYPES[value.tipo],
      accountId: value.cuenta,
      categoryId: value.categoria === "ninguna" ? "none" : value.categoria,
      search: value.q || undefined,
      from: value.desde,
      to: value.hasta,
    },
  };
}
