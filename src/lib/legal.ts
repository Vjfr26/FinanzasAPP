import "server-only";
import { env } from "./env";

/** Responsable del servicio, tomado de las variables LEGAL_*. */
export function legalOwner() {
  const { LEGAL_NAME, LEGAL_TAX_ID, LEGAL_ADDRESS, LEGAL_EMAIL, LEGAL_PHONE } = env();
  return {
    name: LEGAL_NAME ?? "[nombre del responsable]",
    taxId: LEGAL_TAX_ID ?? "[NIF]",
    address: LEGAL_ADDRESS ?? "[dirección]",
    email: LEGAL_EMAIL ?? "[correo de contacto]",
    phone: LEGAL_PHONE ?? "[teléfono]",
    complete: Boolean(LEGAL_NAME && LEGAL_TAX_ID && LEGAL_ADDRESS && LEGAL_EMAIL && LEGAL_PHONE),
  };
}
