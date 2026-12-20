import { describeError } from "./lib/log";

export async function register() {
  // Ningún registro del servidor, ni siquiera los de las librerías, debe contener datos de las personas.
  for (const level of ["error", "warn"] as const) {
    const original = console[level];
    console[level] = (...args: unknown[]) => original(...args.map(describeError));
  }
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.SMTP_URL) {
    const { startReminders } = await import("./server/reminders");
    startReminders();
  }
}
