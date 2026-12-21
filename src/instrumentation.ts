import { describeError } from "./lib/log";

export async function register() {
  // Ningún registro del servidor, ni siquiera los de las librerías, debe contener datos de las personas.
  for (const level of ["error", "warn"] as const) {
    const original = console[level];
    console[level] = (...args: unknown[]) => original(...args.map(describeError));
  }
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.SMTP_URL) {
    const { startReminders } = await import("./server/reminders");
    startReminders();
  } else {
    // El correo está pendiente desde el 21/12/2026: que se vea cada vez que arranca.
    console.warn("\n⚠️  Correo pendiente: SMTP_URL está vacía. No se envían avisos de vencimientos, confirmaciones de cuenta ni de suscripción, ni enlaces para recuperar la contraseña. Sin correo, la app no arranca en público con el registro abierto o con cobro. Cómo activarlo: docs/publicar.md, paso 1.\n");
  }
}
