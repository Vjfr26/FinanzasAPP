import { existsSync } from "node:fs";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

/** Crea y migra una base de datos aparte (…_test). Nunca toca la base de datos de trabajo. */
export async function prepareTestDatabase() {
  if (!process.env.DATABASE_URL && existsSync(".env")) process.loadEnvFile(".env");
  const url = new URL(process.env.DATABASE_URL ?? "");
  if (!url.pathname.endsWith("_test")) {
    const name = `${url.pathname.slice(1)}_test`;
    const admin = new pg.Client({ connectionString: url.href });
    await admin.connect();
    const exists = await admin.query("select 1 from pg_database where datname = $1", [name]);
    if (exists.rowCount === 0) await admin.query(`create database "${name}"`);
    await admin.end();
    url.pathname = `/${name}`;
    process.env.DATABASE_URL = url.href;
  }
  process.env.BETTER_AUTH_SECRET ??= "x".repeat(40);
  const client = new pg.Client({ connectionString: url.href });
  await client.connect();
  await client.query("drop schema public cascade; create schema public; drop schema if exists drizzle cascade");
  await migrate(drizzle(client), { migrationsFolder: "src/db/migrations" });
  await client.end();
}
