import { existsSync } from "node:fs";

// Las variables ya definidas en el sistema tienen prioridad sobre .env.
if (existsSync(".env")) process.loadEnvFile(".env");

export function databaseUrl() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('Falta DATABASE_URL. Ejecuta "npm run setup" o copia .env.example a .env.');
    process.exit(1);
  }
  return url;
}
