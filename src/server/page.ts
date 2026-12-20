import "server-only";
import { cache } from "react";
import { requireContext } from "./context";
import { postDueRules } from "./ledger";

/** Punto de entrada de cada página privada: sesión, configuración y pagos recurrentes al día. */
export const pageContext = cache(async () => {
  const ctx = await requireContext();
  await postDueRules(ctx);
  return ctx;
});
export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
