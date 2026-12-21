import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/db";
import { settings, type Currency } from "@/db/schema";
import { auth } from "@/lib/auth";
import { today, type Day } from "@/lib/finance/dates";

/** Quién hace la petición. Toda consulta y toda acción parte de aquí. */
export interface Context {
  userId: string;
  baseCurrency: Currency;
  timeZone: string;
  today: Day;
  onboarded: boolean;
}

export const getSession = cache(async () => auth().api.getSession({ headers: await headers() }));

export async function loadContext(userId: string): Promise<Context> {
  const find = () => db().query.settings.findFirst({ where: (s, { eq }) => eq(s.userId, userId) });
  let row = await find();
  if (!row) {
    await db().insert(settings).values({ userId }).onConflictDoNothing();
    row = (await find())!;
  }
  return { userId, baseCurrency: row.baseCurrency, timeZone: row.timeZone, today: today(row.timeZone), onboarded: row.onboardedAt !== null };
}

export const getContext = cache(async (): Promise<Context | null> => {
  const session = await getSession();
  return session ? loadContext(session.user.id) : null;
});

/** Para páginas: exige sesión y la configuración inicial terminada. */
export async function requireContext(): Promise<Context> {
  const ctx = await getContext();
  if (!ctx) redirect("/auth/login");
  if (!ctx.onboarded) redirect("/bienvenida");
  return ctx;
}
