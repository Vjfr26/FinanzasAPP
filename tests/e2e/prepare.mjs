// Crea vacía la base de datos de las pruebas y aplica las migraciones.
import pg from "pg";

const url = new URL(process.env.DATABASE_URL);
const name = url.pathname.slice(1);
if (!name.endsWith("_e2e")) throw new Error("Por seguridad, la base de datos de pruebas debe terminar en _e2e");
const admin = new URL(url);
admin.pathname = "/postgres";
const client = new pg.Client({ connectionString: admin.href });
await client.connect();
await client.query(`drop database if exists ${client.escapeIdentifier(name)} with (force)`);
await client.query(`create database ${client.escapeIdentifier(name)}`);
await client.end();
await import("../../scripts/migrate.mjs");
