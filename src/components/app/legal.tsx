import { env } from "@/lib/env";

/** Datos del responsable, tomados de las variables LEGAL_*. */
export function legalOwner() {
  const { LEGAL_NAME, LEGAL_TAX_ID, LEGAL_ADDRESS, LEGAL_EMAIL } = env();
  return { name: LEGAL_NAME ?? "[nombre del responsable]", taxId: LEGAL_TAX_ID, address: LEGAL_ADDRESS, email: LEGAL_EMAIL ?? "[correo de contacto]", complete: Boolean(LEGAL_NAME && LEGAL_TAX_ID && LEGAL_ADDRESS && LEGAL_EMAIL) };
}

export const DraftNotice = () =>
  legalOwner().complete ? null : <p role="note" className="rounded-lg bg-warning-soft px-4 py-3 text-sm text-warning">Borrador: faltan los datos del responsable. Complétalos y revísalo con un profesional antes de ofrecer el servicio al público.</p>;
