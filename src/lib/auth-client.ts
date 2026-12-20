"use client";

import { twoFactorClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({ plugins: [twoFactorClient()] });

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "El correo o la contraseña no son correctos.",
  INVALID_PASSWORD: "La contraseña no es correcta.",
  INVALID_EMAIL: "Escribe un correo válido.",
  EMAIL_NOT_VERIFIED: "Confirma tu correo: te acabamos de enviar un enlace nuevo.",
  USER_ALREADY_EXISTS: "Ya existe una cuenta con ese correo. Inicia sesión.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Ya existe una cuenta con ese correo. Inicia sesión.",
  PASSWORD_TOO_SHORT: "La contraseña debe tener al menos 10 caracteres.",
  PASSWORD_TOO_LONG: "La contraseña es demasiado larga.",
  INVALID_TOKEN: "El enlace no es válido o ha caducado. Pide uno nuevo.",
  INVALID_CODE: "El código no es correcto.",
  INVALID_BACKUP_CODE: "El código de recuperación no es correcto.",
  INVALID_TWO_FACTOR_COOKIE: "La verificación ha caducado. Inicia sesión otra vez.",
  SESSION_EXPIRED: "Por seguridad, vuelve a iniciar sesión antes de hacer esto.",
  SESSION_NOT_FRESH: "Por seguridad, vuelve a iniciar sesión antes de hacer esto.",
  BILLING_UNAVAILABLE: "No hemos podido cancelar tu suscripción, así que no se ha borrado nada. Inténtalo en unos minutos.",
  EMAIL_PASSWORD_SIGN_UP_DISABLED: "El registro está cerrado en este momento.",
};

export function authMessage(error: { code?: string; status?: number } | null): string {
  if (error?.status === 429) return "Demasiados intentos. Espera unos minutos y vuelve a probar.";
  return (error?.code && MESSAGES[error.code]) || "No se ha podido completar. Inténtalo de nuevo.";
}

/** Motivo por el que Google devolvió a la persona sin entrar. */
export function googleMessage(code: string): string {
  if (code === "account_not_linked") return "Ya hay una cuenta con ese correo, pero sin confirmar. Entra con tu contraseña y confirma el correo: después podrás usar Google.";
  if (code === "signup_disabled") return "El registro está cerrado y no hay ninguna cuenta con ese correo de Google.";
  if (code === "access_denied") return "Has cancelado el acceso con Google.";
  return "No se ha podido entrar con Google. Inténtalo de nuevo.";
}
