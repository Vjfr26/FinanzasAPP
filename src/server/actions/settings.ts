"use server";

import { randomBytes } from "node:crypto";
import { and, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { accounts, apiTokens, categories, settings } from "@/db/schema";
import { sha256 } from "@/lib/limits";
import { mailEnabled } from "@/lib/mail";
import { action, UserError } from "../action";
import { accountType, checkbox, currency, id, money, name, timeZone } from "../fields";
import { DEFAULT_CATEGORIES } from "../defaults";

export const completeOnboarding = action(
  z.object({ baseCurrency: currency, timeZone, accountName: name(), accountType, balance: money }),
  async (input, ctx) => {
    await db().transaction(async (tx) => {
      const [first] = await tx
        .update(settings)
        .set({ baseCurrency: input.baseCurrency, timeZone: input.timeZone, onboardedAt: new Date() })
        .where(and(eq(settings.userId, ctx.userId), isNull(settings.onboardedAt)))
        .returning({ userId: settings.userId });
      if (!first) return; // doble clic: ya estaba hecho
      await tx.insert(categories).values(DEFAULT_CATEGORIES.map((c) => ({ ...c, userId: ctx.userId })));
      await tx.insert(accounts).values({
        userId: ctx.userId, name: input.accountName, type: input.accountType, currency: input.baseCurrency, initialBalanceCents: input.balance, color: "#4f46e5",
      });
    });
  },
  { readOnlyPlan: true },
);

export const savePreferences = action(z.object({ baseCurrency: currency, timeZone, emailReminders: checkbox }), async ({ emailReminders, ...input }, ctx) => {
  // Sin correo configurado la casilla no se muestra, así que no se toca lo que hubiera.
  await db().update(settings).set(mailEnabled() ? { ...input, emailReminders } : input).where(eq(settings.userId, ctx.userId));
}, { readOnlyPlan: true });

/** Devuelve la clave una única vez; después solo existe su hash. */
export const createToken = action(z.object({ name: name(40) }), async (input, ctx) => {
  const [{ count }] = await db().select({ count: sql<number>`count(*)::int` }).from(apiTokens).where(eq(apiTokens.userId, ctx.userId));
  if (count >= 10) throw new UserError("Puedes tener como máximo 10 claves. Elimina alguna antes.");
  const token = `fin_${randomBytes(32).toString("base64url")}`;
  await db().insert(apiTokens).values({ userId: ctx.userId, name: input.name, hash: sha256(token), hint: token.slice(-4) });
  return token;
});

export const deleteToken = action(z.object({ id }), async ({ id }, ctx) => {
  await db().delete(apiTokens).where(and(eq(apiTokens.userId, ctx.userId), eq(apiTokens.id, id)));
}, { readOnlyPlan: true });
