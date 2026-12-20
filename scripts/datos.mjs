// Pregunta los datos que faltan para publicar y los guarda en .env.prod. Uso: npm run datos
// Guarda tras cada respuesta, así que se puede cerrar a medias y seguir otro día.
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import nodemailer from "nodemailer";
import { saveEnv } from "./stripe-setup.mjs";

const fail = (message) => {
  throw new Error(message);
};
/** Entre comillas dobles, Node y Docker Compose leen lo mismo si no hay estos signos. */
const quoted = (text) => (/["\\$`]/.test(text) ? fail('No uses comillas dobles, $, ` ni \\.') : `"${text}"`);
const email = (text) => (/^[^\s@<>",;:]+@[^\s@<>",;:]+\.[a-z]{2,}$/i.test(text) ? text.toLowerCase() : fail("Ese correo no está completo."));

export function nif(text) {
  const digits = text.replace(/^PT/i, "").replace(/[\s.]/g, "");
  if (!/^\d{9}$/.test(digits)) fail("El NIF tiene 9 números.");
  const rest = [...digits.slice(0, 8)].reduce((sum, digit, i) => sum + Number(digit) * (9 - i), 0) % 11;
  return Number(digits[8]) === (rest < 2 ? 0 : 11 - rest) ? digits : fail("Ese NIF no es válido: revisa los números.");
}

export function phone(text) {
  const clean = text.replace(/[\s().-]/g, "").replace(/^00/, "+");
  if (/^[239]\d{8}$/.test(clean)) return quoted(`+351${clean}`);
  return /^\+\d{8,15}$/.test(clean) ? quoted(clean) : fail("Escríbelo con prefijo, por ejemplo +351 912 345 678.");
}

const QUESTIONS = [
  { title: "Quién responde del servicio (sale en los textos legales)" },
  { key: "LEGAL_NAME", ask: "Tu nombre legal completo", parse: (t) => (t.includes(" ") ? quoted(t) : fail("Escribe nombre y apellidos, como en Finanças.")) },
  { key: "LEGAL_TAX_ID", ask: "Tu NIF", parse: nif },
  { key: "LEGAL_ADDRESS", ask: "Tu dirección, con código postal y ciudad", parse: (t) => (/\b\d{4}-\d{3}\b/.test(t) ? quoted(t) : fail("Falta el código postal, por ejemplo 1000-001.")) },
  { key: "LEGAL_PHONE", ask: "Teléfono de contacto", parse: phone },
  { key: "LEGAL_EMAIL", ask: "Correo de contacto", parse: email },
  { title: "Correo con el que la app envía avisos (Google Workspace)" },
  { key: "SMTP_URL", mail: true },
  { title: "Registro y acceso con Google (guía: docs/publicar.md)" },
  { key: "GOOGLE_CLIENT_ID", ask: "Identificador de cliente", parse: (t) => (/^[\w-]+\.apps\.googleusercontent\.com$/.test(t) ? t : fail("Termina en .apps.googleusercontent.com.")) },
  { key: "GOOGLE_CLIENT_SECRET", ask: "Secreto de cliente", secret: true, parse: (t) => (/^[\w-]{20,}$/.test(t) ? t : fail("No parece completo: cópialo otra vez.")) },
  { title: "Tu cuenta" },
  { key: "FREE_ACCOUNT_EMAILS", ask: "Correo con el que usarás la app, para no cobrarte", parse: email },
];

/** Entra en el correo sin enviar nada. "clave" = contraseña rechazada; "red" = no se ha podido comprobar. */
async function checkMail(url) {
  const transport = nodemailer.createTransport({ url, connectionTimeout: 15_000, greetingTimeout: 15_000, socketTimeout: 15_000 });
  try {
    await transport.verify();
    return "bien";
  } catch (error) {
    return error.code === "EAUTH" ? "clave" : "red";
  } finally {
    transport.close();
  }
}

async function askMail({ ask, say, check, save }) {
  for (;;) {
    const typed = await ask("Correo con el que entras en Google Workspace: ");
    if (!typed) return;
    let user;
    try {
      user = email(typed);
    } catch (error) {
      say(`  ✘ ${error.message}`);
      continue;
    }
    say("  Crea una contraseña de aplicación en https://myaccount.google.com/apppasswords");
    const password = (await ask("Pégala aquí (no se verá): ", true)).replace(/\s/g, "");
    if (!password) return;
    if (!/^[a-z]{16}$/i.test(password)) {
      say("  ✘ Son 16 letras. No es tu contraseña normal de Google.");
      continue;
    }
    const url = `smtps://${encodeURIComponent(user)}:${password}@smtp.gmail.com:465`;
    say("  Comprobando el acceso…");
    const result = await check(url);
    if (result === "clave") {
      say("  ✘ Google la rechaza. Revisa el correo y la contraseña de aplicación.");
      continue;
    }
    save({ SMTP_URL: url, MAIL_FROM: `"FinanzasAPP <${user}>"` });
    say(result === "bien" ? "  ✔ Guardado: el correo funciona." : "  ✔ Guardado, pero sin comprobar: no hay conexión con Google.");
    return;
  }
}

export async function fill({ path, ask, say, check }) {
  const save = (values) => saveEnv(path, values);
  const current = () => parseEnv(readFileSync(path, "utf8"));
  say("Escribe cada dato y pulsa Intro. Para saltar uno, o dejarlo como está, pulsa solo Intro.");
  for (const question of QUESTIONS) {
    if (question.title) {
      say(`\n${question.title}`);
      continue;
    }
    if (current()[question.key]) say("  (ya está relleno)");
    if (question.mail) {
      await askMail({ ask, say, check, save });
      continue;
    }
    for (;;) {
      const typed = (await ask(`${question.ask}: `, question.secret)).replace(/\s+/g, " ").trim();
      if (!typed) break;
      try {
        save({ [question.key]: question.parse(typed) });
        say("  ✔ Guardado.");
        break;
      } catch (error) {
        say(`  ✘ ${error.message}`);
      }
    }
  }
  const values = current();
  const missing = QUESTIONS.filter((q) => q.key && !values[q.key]).map((q) => q.ask ?? "Correo de Google Workspace");
  say(missing.length ? `\nFalta: ${missing.join("; ")}.\nRepite «npm run datos» cuando los tengas.` : "\n✔ Está todo.");
  return missing;
}

async function main() {
  const path = process.argv[2] ?? ".env.prod";
  if (!existsSync(path)) fail(`No encuentro ${path}. Créalo con: cp .env.example ${path}`);
  if (!process.stdin.isTTY) fail("Ejecútalo en una terminal: npm run datos");
  let hidden = false;
  // Se escribe al momento: en diferido, la pregunta llegaría cuando "hidden" ya está activo y no se vería.
  const output = new Writable({
    write(chunk, _encoding, done) {
      if (!hidden) process.stdout.write(chunk);
      done();
    },
  });
  const terminal = createInterface({ input: process.stdin, output, terminal: true, historySize: 0 });
  let finished = false;
  terminal.on("close", () => {
    if (finished) return;
    console.log("\nCerrado. Lo que ponía «Guardado» está a salvo.");
    process.exit(130);
  });
  const ask = async (prompt, secret = false) => {
    const answer = terminal.question(prompt);
    hidden = secret;
    const text = await answer;
    if (secret) process.stdout.write("\n");
    hidden = false;
    return text.trim();
  };
  await fill({ path, ask, say: console.log, check: checkMail });
  finished = true;
  terminal.close();
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main().catch((error) => {
    console.error(`✘ ${error.message}`);
    process.exit(1);
  });
}
