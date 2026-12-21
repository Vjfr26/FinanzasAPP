// Copia de la base de datos local en ./backups. Restaurar: ver README.
import { spawnSync } from "node:child_process";
import { closeSync, mkdirSync, openSync, rmSync, statSync } from "node:fs";

const file = `backups/finanzas-${new Date().toISOString().slice(0, 19).replace(/[-:]/g, "").replace("T", "-")}.dump`;
mkdirSync("backups", { recursive: true, mode: 0o700 });
const out = openSync(file, "wx", 0o600); // contiene todos tus datos: solo lo lee tu usuario
const result = spawnSync("docker", ["compose", "exec", "-T", "db", "pg_dump", "-U", "finanzas", "-d", "finanzas", "-Fc"], { stdio: ["ignore", out, "inherit"] });
closeSync(out);
if (result.status !== 0 || statSync(file).size === 0) {
  rmSync(file);
  console.error("✖ No se ha podido hacer la copia. ¿Está la base de datos en marcha? (npm run db:up)");
  process.exit(1);
}
console.log(`✔ Copia guardada en ${file}`);
