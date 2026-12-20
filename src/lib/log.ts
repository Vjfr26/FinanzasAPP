import { DrizzleQueryError } from "drizzle-orm/errors";

/** Código de PostgreSQL de un error, aunque venga envuelto en otros. */
export function databaseError(error: unknown): { code: string; constraint?: string } | null {
  for (let current = error; current instanceof Error; current = current.cause) {
    const { code, constraint } = current as { code?: unknown; constraint?: string };
    if (typeof code === "string" && /^\d[0-9A-Z]{4}$/.test(code)) return { code, constraint };
  }
  return null;
}

/**
 * Prepara un error para el registro del servidor.
 * El mensaje de una consulta fallida incluye sus valores (importes, correos…), así que solo se conserva la causa técnica.
 */
export function describeError(value: unknown): unknown {
  if (typeof value === "string") return value.replace(/Failed query:[\s\S]*/, "[consulta fallida]");
  for (let current = value; current instanceof Error; current = current.cause) {
    if (!(current instanceof DrizzleQueryError) && !current.message.includes("Failed query:")) continue;
    const pg = databaseError(value);
    const { digest } = value as { digest?: string };
    const reason = pg ? `PostgreSQL ${pg.code} ${pg.constraint ?? ""}`.trim() : ((current.cause as { code?: string } | undefined)?.code ?? "sin detalle");
    return `Error de base de datos: ${reason}${digest ? ` (código ${digest})` : ""}`;
  }
  const pg = databaseError(value);
  return pg ? `Error de base de datos: PostgreSQL ${pg.code} ${pg.constraint ?? ""}`.trim() : value;
}
