import "server-only";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "@/lib/env";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

// En desarrollo Next recarga los módulos: se reutiliza la conexión para no agotar el límite.
const globalForDb = globalThis as unknown as { finanzasDb?: Database };

function connect(): Database {
  const pool = new Pool({ connectionString: env().DATABASE_URL, max: 10, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 5_000 });
  pool.on("error", (error) => console.error("Conexión inactiva perdida con la base de datos:", error.message));
  return drizzle(pool, { schema });
}

/** Se conecta en el primer uso, de modo que compilar no necesita base de datos. */
export function db(): Database {
  return (globalForDb.finanzasDb ??= connect());
}
