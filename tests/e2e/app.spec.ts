import { createHmac } from "node:crypto";
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

const PASSWORD = "una frase larga de prueba";
let counter = 0;
const newEmail = () => `persona-${process.pid}-${Date.now()}-${counter++}@example.test`;

/** Cualquier error de consola (hidratación, CSP, red) hace fallar la prueba. */
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  return errors;
}

async function signUp(page: Page, balance = "1000", email = newEmail()) {
  await page.goto("/auth/register");
  await page.getByLabel("Nombre").fill("Ana Prueba");
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await page.getByLabel("¿Cuánto hay ahora mismo?").fill(balance);
  await page.getByRole("button", { name: "Empezar" }).click();
  await expect(page.getByRole("heading", { name: "Hola, Ana" })).toBeVisible();
  return email;
}

async function signIn(page: Page, email: string, path = "/auth/login") {
  await page.goto(path);
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
}

async function addExpense(page: Page, description: string, amount: string) {
  await page.getByRole("banner").getByRole("button", { name: "Añadir movimiento" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Importe (EUR)").fill(amount);
  await dialog.getByLabel("Descripción").fill(description);
  await dialog.getByLabel("Categoría").selectOption({ label: "Supermercado" });
  await dialog.getByRole("button", { name: "Guardar" }).click();
  await expect(dialog).toBeHidden();
}

/** Código TOTP (RFC 6238), como el que calcula la app del móvil. */
function totp(secret: string) {
  const bits = [...secret.replace(/=+$/, "")].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  const key = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
  const time = Buffer.alloc(8);
  time.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const hash = createHmac("sha1", key).update(time).digest();
  return String((hash.readUInt32BE(hash[19] & 15) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

test("alta, primer gasto, edición y borrado", async ({ page }) => {
  const errors = watchErrors(page);
  await signUp(page);
  await addExpense(page, "Compra semanal", "45,30");
  await expect(page.getByText("954,70")).not.toHaveCount(0);

  await page.goto("/transactions");
  await page.getByRole("button", { name: "Editar Compra semanal" }).click();
  await page.getByRole("dialog").getByLabel("Importe (EUR)").fill("");
  await page.getByRole("dialog").getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByRole("dialog").getByText("Escribe un importe válido")).toBeVisible();
  await page.getByRole("dialog").getByLabel("Importe (EUR)").fill("50");
  await page.getByRole("dialog").getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("-50,00")).toBeVisible();

  await page.getByRole("button", { name: "Eliminar Compra semanal" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Eliminar" }).click();
  await expect(page.getByText("Todavía no hay movimientos")).toBeVisible();
  await page.goto("/accounts");
  await expect(page.getByText("1.000,00")).toBeVisible();
  expect(errors).toEqual([]);
});

test("importar un extracto dos veces no duplica y se puede exportar", async ({ page }) => {
  await signUp(page, "0");
  const csv = "Titular;Ana\nData Mov.;Descrição;Débito;Crédito\n01-12-2026;CAFÉ;1,20;\n02-12-2026;SALÁRIO;;1.500,00\n";
  for (const message of ["2 movimientos importados", "2 ya estaban"]) {
    await page.goto("/transactions/importar");
    await page.locator("input[type=file]").setInputFiles({ name: "extracto.csv", mimeType: "text/csv", buffer: Buffer.from(csv, "latin1") });
    await expect(page.getByText("2 movimientos listos")).toBeVisible();
    await page.getByRole("button", { name: "Importar 2 movimientos" }).click();
    await expect(page.getByText(message)).toBeVisible();
  }
  await expect(page.getByText("2 movimientos", { exact: true })).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Exportar" }).click();
  const text = await readFile(await (await download).path(), "utf8");
  expect(text).toContain("CAFÉ;Gasto;-1,20;EUR");
});

test("facturas: PDF, pago, API y aislamiento entre personas", async ({ page, browser, request }) => {
  await signUp(page);
  await page.goto("/facturas");
  await page.getByRole("button", { name: "Añadir factura" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Proveedor").fill("MEO");
  await dialog.getByLabel("Número de factura").fill("FT 1");
  await dialog.getByLabel("Importe").fill("30");
  await dialog.getByLabel("PDF (opcional)").setInputFiles({ name: "f.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7 prueba") });
  await dialog.getByRole("button", { name: "Guardar" }).click();
  const link = page.getByRole("link", { name: "Descargar el PDF de MEO FT 1" });
  const href = (await link.getAttribute("href"))!;
  expect(await (await page.request.get(href)).text()).toBe("%PDF-1.7 prueba");
  expect((await request.get(href)).status()).toBe(401);

  const other = await browser.newContext();
  const stranger = await other.newPage();
  await signUp(stranger, "5");
  expect((await stranger.request.get(href)).status()).toBe(404);
  expect(await (await stranger.request.get("/api/export/all")).text()).not.toContain("FT 1");
  await other.close();

  await page.getByRole("button", { name: "Pagar MEO FT 1" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Marcar como pagada" }).click();
  await expect(page.getByText("Estás al día.")).toBeVisible();
  await page.goto("/accounts");
  await expect(page.getByText("970,00")).toBeVisible();

  await page.goto("/settings");
  await page.getByLabel("Nombre de la clave").fill("Prueba");
  await page.getByRole("button", { name: "Crear clave" }).click();
  const token = await page.getByTestId("api-token").innerText();
  const data = { invoices: [{ provider: "Águas", number: "A1", issueDate: "2026-12-01", amount: "45,30" }] };
  const sent = await request.post("/api/v1/invoices", { headers: { Authorization: `Bearer ${token}` }, data });
  expect(await sent.json()).toEqual({ created: 1, updated: 0 });
  expect((await request.post("/api/v1/invoices", { headers: { Authorization: `Bearer ${token.slice(0, -1)}_` }, data })).status()).toBe(401);
  expect((await request.post("/api/v1/invoices", { headers: { Authorization: `Bearer ${token}` }, data: { invoices: [{ ...data.invoices[0], amount: "Fatura" }] } })).status()).toBe(422);
  await page.goto("/facturas");
  await expect(page.getByText("Águas")).toBeVisible();
});

test("verificación en dos pasos, cierre de sesión y borrado de la cuenta", async ({ page }) => {
  const email = await signUp(page);
  await page.goto("/settings");
  // Sin correo configurado, Configuración avisa de que faltan los avisos por correo.
  await expect(page.getByRole("status").filter({ hasText: "falta configurar el envío de correos" })).toBeVisible();
  await expect(page.getByLabel("Avísame por correo de lo que vence")).toHaveCount(0);
  await page.getByRole("button", { name: "Activar" }).click();
  await page.getByLabel("Confirma tu contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Continuar" }).click();
  const secret = await page.getByTestId("totp-secret").innerText();
  await page.getByLabel("Código de 6 cifras").fill(totp(secret));
  await page.getByRole("button", { name: "Comprobar y activar" }).click();
  const code = await page.getByRole("dialog").locator("li").first().innerText();
  await page.getByRole("button", { name: "Ya los he guardado" }).click();
  await expect(page.getByText("Activada")).toBeVisible();

  const signOut = async () => {
    await page.getByRole("button", { name: "Tu cuenta" }).click();
    await page.getByRole("menuitem", { name: "Cerrar sesión" }).click();
    await expect(page.getByRole("heading", { name: "Te damos la bienvenida" })).toBeVisible();
  };
  await signOut();
  // Un "next" hacia otra web se ignora.
  await signIn(page, email, "/auth/login?next=//example.com");
  await page.getByLabel("Código", { exact: true }).fill("000000");
  await page.getByRole("button", { name: "Verificar" }).click();
  await expect(page.getByText("El código no es correcto.")).toBeVisible();
  await page.getByLabel("Código", { exact: true }).fill(totp(secret));
  await page.getByRole("button", { name: "Verificar" }).click();
  await expect(page).toHaveURL(/localhost:3100\/overview/);
  await signOut();
  await signIn(page, email);
  await page.getByRole("button", { name: "No tengo acceso a la app" }).click();
  await page.getByLabel("Código de recuperación").fill(code);
  await page.getByRole("button", { name: "Verificar" }).click();
  await expect(page).toHaveURL(/localhost:3100\/overview/);

  await page.goto("/settings");
  await page.getByRole("button", { name: "Eliminar mi cuenta" }).click();
  await page.getByLabel("Tu contraseña").fill(PASSWORD);
  await page.getByLabel("Escribe ELIMINAR").fill("ELIMINAR");
  await page.getByRole("button", { name: "Eliminar para siempre" }).click();
  await expect(page.getByRole("link", { name: "Crear mi cuenta" })).toBeVisible();
  await signIn(page, email);
  await expect(page.getByText("El correo o la contraseña no son correctos.")).toBeVisible();
});

test("todas las pantallas cargan sin errores ni desbordarse, en móvil y modo oscuro", async ({ page }) => {
  const errors = watchErrors(page);
  await signUp(page);
  await addExpense(page, "Una compra con un nombre larguísimo que no debería romper el diseño de la lista de movimientos", "1234567,89");
  for (const [width, colorScheme] of [[360, "dark"], [1280, "light"]] as const) {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ colorScheme });
    for (const path of ["overview", "transactions", "transactions/importar", "accounts", "servicios", "facturas", "budgets", "goals", "debts", "investments", "reports", "categories", "settings"]) {
      await page.goto(`/${path}`);
      await expect(page.locator("main h1")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${path} a ${width}px`).toBeLessThanOrEqual(0);
    }
  }
  expect(errors).toEqual([]);
});

test("sin sesión no se ve nada privado y los intentos de acceso tienen límite", async ({ page, request }) => {
  await page.goto("/transactions?tipo=gastos");
  await expect(page).toHaveURL(/\/auth\/login\?next=/);
  expect((await request.get("/favicon.ico")).headers()["content-type"]).toContain("image/");
  // Los textos legales se ven desde cualquier página, pero no salen en buscadores.
  const legal = ["aviso", "identificacao", "terminos", "termos", "privacidad", "privacidade"].map((name) => `/legal/${name}`);
  for (const path of legal) expect(await (await request.get(path)).text(), path).toMatch(/<meta name="robots" content="[^"]*noindex/);
  expect(await (await request.get("/")).text()).not.toContain("noindex");
  for (const path of ["/api/export/all", "/api/export/transactions", "/api/invoices/00000000-0000-4000-8000-000000000000/file"]) {
    expect((await request.get(path)).status(), path).toBe(401);
  }
  const email = newEmail();
  let status = 0;
  // IP propia: las demás pruebas inician sesión a la vez y comparten el límite.
  for (let i = 0; i < 16 && status !== 429; i++) {
    status = (await request.post("/api/auth/sign-in/email", { data: { email, password: "incorrecta-123" }, headers: { Origin: "http://localhost:3100", "X-Forwarded-For": "203.0.113.9" } })).status();
  }
  expect(status).toBe(429);
});
