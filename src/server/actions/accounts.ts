"use server";

import { and, eq, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { accounts, recurringRules, transactions, valuations } from "@/db/schema";
import { action, UserError } from "../action";
import { accountType, color, currency, day, id, money, name, optionalId, scope } from "../fields";
import { ownAccount } from "../ledger";

export const saveAccount = action(
  z.object({ id: optionalId, name: name(), type: accountType, currency, scope, initialBalance: money, color }),
  async ({ id, initialBalance, ...input }, ctx) => {
    const values = { ...input, initialBalanceCents: initialBalance };
    if (!id) {
      await db().insert(accounts).values({ ...values, userId: ctx.userId });
      return;
    }
    const current = await ownAccount(db(), ctx, id, "name");
    if (current.currency !== input.currency) {
      const [used] = await db()
        .select({ id: transactions.id })
        .from(transactions)
        .where(and(eq(transactions.userId, ctx.userId), or(eq(transactions.accountId, id), eq(transactions.toAccountId, id))))
        .limit(1);
      if (used) throw new UserError("No se puede cambiar la moneda de una cuenta con movimientos.", "currency");
    }
    await db().update(accounts).set(values).where(and(eq(accounts.userId, ctx.userId), eq(accounts.id, id)));
  },
);

export const setAccountArchived = action(z.object({ id, archived: z.boolean() }), async ({ id, archived }, ctx) => {
  await db().transaction(async (tx) => {
    await tx.update(accounts).set({ archived }).where(and(eq(accounts.userId, ctx.userId), eq(accounts.id, id)));
    // Una cuenta archivada no debe seguir generando cobros.
    if (archived) await tx.update(recurringRules).set({ active: false }).where(and(eq(recurringRules.userId, ctx.userId), eq(recurringRules.accountId, id)));
  });
});

export const deleteAccount = action(z.object({ id }), async ({ id }, ctx) => {
  await db().delete(accounts).where(and(eq(accounts.userId, ctx.userId), eq(accounts.id, id)));
});

export const saveValuation = action(z.object({ accountId: id, date: day, value: money }), async ({ accountId, date, value }, ctx) => {
  const account = await ownAccount(db(), ctx, accountId);
  if (account.type !== "INVESTMENT") throw new UserError("Solo se valoran las cuentas de inversión.");
  if (date > ctx.today) throw new UserError("La fecha no puede ser futura.", "date");
  if (value < 0) throw new UserError("El valor no puede ser negativo.", "value");
  await db()
    .insert(valuations)
    .values({ userId: ctx.userId, accountId, date, valueCents: value })
    .onConflictDoUpdate({ target: [valuations.accountId, valuations.date], set: { valueCents: value } });
});
