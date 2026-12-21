import { expect, test } from "@playwright/test";
import { MAIL_PORT, MAIL_URL } from "../../playwright.config";
import { linkIn, startSmtp } from "../smtp";

test.use({ baseURL: MAIL_URL });

test("con correo: confirmar la cuenta, recuperar la contraseña y activar los avisos", async ({ page }) => {
  const smtp = await startSmtp(MAIL_PORT);
  try {
    const email = `correo-${Date.now()}@example.test`;
    const fill = async (password: string) => {
      await page.goto("/auth/login");
      await page.getByLabel("Correo electrónico").fill(email);
      await page.getByLabel("Contraseña", { exact: true }).fill(password);
      await page.getByRole("button", { name: "Iniciar sesión" }).click();
    };
    const lastMail = async (subject: string) => {
      await expect.poll(() => smtp.mails.at(-1)?.subject).toBe(subject);
      expect(smtp.mails.at(-1)!.to).toBe(email);
      return linkIn(smtp.mails.at(-1)!);
    };
    const register = async () => {
      await page.goto("/auth/register");
      await page.getByLabel("Nombre").fill("Ana Correo");
      await page.getByLabel("Correo electrónico").fill(email);
      await page.getByLabel("Contraseña").fill("una frase larga de prueba");
      await page.getByRole("button", { name: "Crear cuenta" }).click();
      await expect(page.getByRole("heading", { name: "Revisa tu correo" })).toBeVisible();
    };

    await register();
    const confirm = await lastMail("Confirma tu correo");
    await fill("una frase larga de prueba");
    await expect(page.getByText("Confirma tu correo: te acabamos de enviar un enlace nuevo.")).toBeVisible();
    await page.goto(confirm);
    await page.getByLabel("¿Cuánto hay ahora mismo?").fill("100");
    await page.getByRole("button", { name: "Empezar" }).click();
    await expect(page.getByRole("heading", { name: "Hola, Ana" })).toBeVisible();

    await page.goto("/settings");
    await expect(page.getByText("falta configurar el envío de correos")).toHaveCount(0);
    await page.getByLabel("Avísame por correo de lo que vence").check();
    await page.getByRole("button", { name: "Guardar" }).last().click();
    await expect(page.getByText("Preferencias guardadas")).toBeVisible();
    await page.reload();
    await expect(page.getByLabel("Avísame por correo de lo que vence")).toBeChecked();

    // Registrarse con un correo ya usado no lo revela en pantalla: avisa a su dueño.
    await page.context().clearCookies();
    await register();
    await lastMail("Ya tienes una cuenta");

    await page.goto("/auth/forgot-password");
    await page.getByLabel("Correo electrónico").fill(email);
    await page.getByRole("button", { name: "Enviar enlace" }).click();
    await expect(page.getByRole("heading", { name: "Revisa tu correo" })).toBeVisible();
    const reset = await lastMail("Restablece tu contraseña");
    await page.goto(reset);
    await page.getByLabel("Contraseña nueva").fill("otra frase larga distinta");
    await page.getByRole("button", { name: "Guardar contraseña" }).click();
    await expect(page).toHaveURL(/cambiada=1/);
    await fill("una frase larga de prueba");
    await expect(page.getByText("El correo o la contraseña no son correctos.")).toBeVisible();
    await fill("otra frase larga distinta");
    await expect(page.getByRole("heading", { name: "Hola, Ana" })).toBeVisible();
    await page.context().clearCookies();
    await page.goto(reset); // el enlace solo sirve una vez
    await expect(page.getByRole("heading", { name: "El enlace ha caducado" })).toBeVisible();
  } finally {
    await smtp.close();
  }
});
