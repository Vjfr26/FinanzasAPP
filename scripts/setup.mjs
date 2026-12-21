// Prepara la app desde cero: crea .env, levanta la base de datos y aplica las migraciones.
import { execSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";

const run = (cmd) => execSync(cmd, { stdio: "inherit" });

if (existsSync(".env")) {
  console.log("✔ .env ya existe; no se modifica.");
} else {
  const password = randomBytes(24).toString("hex");
  const port = process.env.POSTGRES_PORT ?? "54329";
  writeFileSync(
    ".env",
    [
      "# Generado por npm run setup. No lo subas a git. Opciones: .env.example",
      `POSTGRES_PASSWORD=${password}`,
      `POSTGRES_PORT=${port}`,
      `DATABASE_URL=postgres://finanzas:${password}@127.0.0.1:${port}/finanzas`,
      `BETTER_AUTH_SECRET=${randomBytes(48).toString("base64url")}`,
      "APP_URL=http://localhost:3000",
      "",
    ].join("\n"),
    { mode: 0o600 },
  );
  console.log("✔ Creado .env con claves aleatorias.");
}

try {
  execSync("docker info", { stdio: "ignore" });
} catch {
  console.error("✖ Docker no está en marcha. Ábrelo y repite: npm run setup");
  process.exit(1);
}
run("docker compose up -d --wait db");
run("node scripts/migrate.mjs");
console.log("\nListo. Arranca la app con:  npm run dev   y abre http://localhost:3000");
