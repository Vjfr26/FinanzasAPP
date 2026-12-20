import { mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseEnv } from "node:util";
import { expect, it } from "vitest";
import { fill, nif, phone } from "../../scripts/datos.mjs";

const EMPTY = "# Nota\nDOMAIN=ejemplo.test\nSMTP_URL=\nMAIL_FROM=\"Viejo <a@b.test>\"\nLEGAL_NAME=\nLEGAL_TAX_ID=\nLEGAL_ADDRESS=\nLEGAL_EMAIL=\nLEGAL_PHONE=\nGOOGLE_CLIENT_ID=\nGOOGLE_CLIENT_SECRET=\nFREE_ACCOUNT_EMAILS=\n";
const APP_PASSWORD = "abcd efgh ijkl mnop";

async function answer(answers: string[], check: (url: string) => Promise<string> = async () => "bien", start = EMPTY) {
  const path = join(mkdtempSync(join(tmpdir(), "datos-")), ".env.prod");
  writeFileSync(path, start);
  const said: string[] = [];
  const hidden: string[] = [];
  const missing = await fill({
    path, check, say: (text: string) => void said.push(text),
    ask: async (prompt: string, secret?: boolean) => {
      if (secret) hidden.push(prompt);
      return answers.shift() ?? "";
    },
  });
  return { path, text: readFileSync(path, "utf8"), values: parseEnv(readFileSync(path, "utf8")), said: said.join("\n"), hidden, missing };
}

it("guarda todos los datos, sin enseñarlos y sin tocar el resto", async () => {
  const secret = "GOCSPX-abcdefghijklmnopqrst";
  const tried: string[] = [];
  const r = await answer(
    ["Ana d'Ávila Núñez", "PT 123 456 789", "Rua do Ouro 1, 2.º #3, 1000-001 Lisboa", "912 345 678", "Hola@Ejemplo.test", "info@ejemplo.test", APP_PASSWORD, "12-ab.apps.googleusercontent.com", secret, "ana@ejemplo.test"],
    async (url) => (tried.push(url), "bien"),
  );
  expect(r.missing).toEqual([]);
  expect(r.values).toMatchObject({
    DOMAIN: "ejemplo.test", LEGAL_NAME: "Ana d'Ávila Núñez", LEGAL_TAX_ID: "123456789", LEGAL_ADDRESS: "Rua do Ouro 1, 2.º #3, 1000-001 Lisboa", LEGAL_PHONE: "+351912345678", LEGAL_EMAIL: "hola@ejemplo.test",
    SMTP_URL: "smtps://info%40ejemplo.test:abcdefghijklmnop@smtp.gmail.com:465", MAIL_FROM: "FinanzasAPP <info@ejemplo.test>", GOOGLE_CLIENT_SECRET: secret, FREE_ACCOUNT_EMAILS: "ana@ejemplo.test",
  });
  expect(tried).toEqual([r.values.SMTP_URL]);
  expect(r.hidden).toHaveLength(2);
  expect(r.said).not.toMatch(/GOCSPX|abcdefgh/);
  expect(r.text.startsWith("# Nota\n")).toBe(true);
  expect(statSync(r.path).mode & 0o777).toBe(0o600);
});

it("Intro no cambia nada y dice qué falta", async () => {
  const r = await answer([]);
  expect(r.text).toBe(EMPTY);
  expect(r.missing).toHaveLength(9);
  expect(r.said).toContain("Falta: Tu nombre legal completo");
});

it("explica cada error y vuelve a preguntar sin guardar lo incorrecto", async () => {
  const r = await answer(["Ana", 'Ana "Nana" Gil', "Ana Gil", "123456780", "", "Rua 1, Lisboa", ""]);
  expect(r.values).toMatchObject({ LEGAL_NAME: "Ana Gil", LEGAL_TAX_ID: "", LEGAL_ADDRESS: "" });
  expect(r.said).toMatch(/nombre y apellidos[\s\S]*comillas dobles[\s\S]*NIF no es válido[\s\S]*Falta el código postal/);
});

it("no guarda una contraseña de correo que Google rechaza; sin conexión, la guarda y avisa", async () => {
  const skip = ["", "", "", "", ""];
  const rejected = await answer([...skip, "info@ejemplo.test", "mi contraseña normal", "info@ejemplo.test", APP_PASSWORD, ""], async () => "clave");
  expect(rejected.values).toMatchObject({ SMTP_URL: "", MAIL_FROM: "Viejo <a@b.test>" });
  expect(rejected.said).toMatch(/Son 16 letras[\s\S]*Google la rechaza/);
  const offline = await answer([...skip, "info@ejemplo.test", APP_PASSWORD], async () => "red");
  expect(offline.values.SMTP_URL).toContain("smtp.gmail.com");
  expect(offline.said).toContain("sin comprobar");
});

it("reconoce NIF y teléfonos", () => {
  expect(nif("123456789")).toBe("123456789");
  expect(() => nif("12345678")).toThrow("9 números");
  expect(phone("00351 21 234 56 78")).toBe('"+351212345678"');
  expect(phone("+34 600 100 200")).toBe('"+34600100200"');
  expect(() => phone("12345")).toThrow("prefijo");
});
