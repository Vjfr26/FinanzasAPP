import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import { databaseUrl } from "./load-env.mjs";

const client = new pg.Client({ connectionString: databaseUrl() });
await client.connect();
try {
  // Evita que dos instancias migren a la vez.
  await client.query("select pg_advisory_lock(727274)");
  await migrate(drizzle(client), { migrationsFolder: "src/db/migrations" });
  console.log("✔ Base de datos al día.");
} finally {
  await client.end();
}
