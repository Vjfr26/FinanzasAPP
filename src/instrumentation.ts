import { describeError } from "./lib/log";

/** Ningún registro del servidor, ni siquiera los de las librerías, debe contener datos de las personas. */
export function register() {
  for (const level of ["error", "warn"] as const) {
    const original = console[level];
    console[level] = (...args: unknown[]) => original(...args.map(describeError));
  }
}
