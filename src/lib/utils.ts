import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

/** Solo rutas internas: evita que un enlace manipulado lleve a otra web tras iniciar sesión. */
export const safeNext = (next: string | null | undefined) => (next && /^\/(?![/\\])[^\\\s]*$/.test(next) ? next : "/overview");
