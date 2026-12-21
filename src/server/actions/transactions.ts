"use server";

import { createHash } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { categories, transactions } from "@/db/schema";
import { MAX_CENTS } from "@/lib/finance/money";
import { action, UserError } from "../action";
import { color, day, id, name, optionalId, optionalMoney, optionalText, positiveMoney } from "../fields";
import { checkCategory, ownAccount, removeTransaction } from "../ledger";

export const saveTransaction = action(
  z.object({
    id: optionalId,
    type: z.enum(["INCOME", "EXPENSE", "TRANSFER"]),
    date: day,
    description: name(200),
    notes: optionalText(1000),
    amount: positiveMoney,
    accountId: id,
    toAccountId: optionalId,
    toAmount: optionalMoney,
    categoryId: optionalId,
  }),
  async (input, ctx) => {
    await db().transaction(async (tx) => {
      const account = await ownAccount(tx, ctx, input.accountId);
      let transfer: { toAccountId: string | null; toAmountCents: number | null } = { toAccountId: null, toAmountCents: null };
      if (input.type === "TRANSFER") {
        if (!input.toAccountId) throw new UserError("Elige la cuenta de destino.", "toAccountId");
        if (input.toAccountId === input.accountId) throw new UserError("El origen y el destino deben ser distintos.", "toAccountId");
        const target = await ownAccount(tx, ctx, input.toAccountId, "toAccountId");
        if (target.currency !== account.currency && input.toAmount === null) {
          throw new UserError(`Escribe cuánto llega en ${target.currency}.`, "toAmount");
        }
        transfer = { toAccountId: target.id, toAmountCents: target.currency === account.currency ? input.amount : input.toAmount };
      } else {
        await checkCategory(tx, ctx, input.categoryId, input.type);
      }
      const values = {
        type: input.type, date: input.date, description: input.description, notes: input.notes, amountCents: input.amount,
        accountId: input.accountId, categoryId: input.type === "TRANSFER" ? null : input.categoryId, ...transfer,
      };
      if (!input.id) {
        await tx.insert(transactions).values({ ...values, userId: ctx.userId });
        return;
      }
      const owned = and(eq(transactions.userId, ctx.userId), eq(transactions.id, input.id));
      const [current] = await tx.select().from(transactions).where(owned).for("update");
      if (!current) throw new UserError("Ese movimiento ya no existe.");
      if (current.debtId && (current.amountCents !== input.amount || current.type !== input.type)) {
        throw new UserError("Este movimiento es el pago de una deuda. Para cambiar el importe, bórralo y registra el pago de nuevo.", "amount");
      }
      await tx.update(transactions).set(values).where(owned);
    });
  },
);

export const deleteTransaction = action(z.object({ id }), async ({ id }, ctx) => removeTransaction(ctx, id));

export const importTransactions = action(
  z.object({
    accountId: id,
    rows: z
      .array(
        z.object({
          date: day,
          description: name(200),
          cents: z.number().int().min(-MAX_CENTS).max(MAX_CENTS).refine((v) => v !== 0),
          categoryId: optionalId,
        }),
      )
      .min(1, "No hay movimientos que importar.")
      .max(5000, "Importa como máximo 5000 movimientos cada vez."),
  }),
  async ({ accountId, rows }, ctx) => {
    await ownAccount(db(), ctx, accountId);
    const kinds = new Map(
      (await db().select({ id: categories.id, kind: categories.kind }).from(categories).where(eq(categories.userId, ctx.userId))).map((c) => [c.id, c.kind]),
    );
    // Dos cafés iguales el mismo día son dos movimientos; el mismo extracto subido dos veces, no.
    const seen = new Map<string, number>();
    const values = rows.map((row) => {
      const base = [accountId, row.date, row.description, row.cents].join("|");
      const repeat = (seen.get(base) ?? 0) + 1;
      seen.set(base, repeat);
      const type = row.cents > 0 ? ("INCOME" as const) : ("EXPENSE" as const);
      return {
        userId: ctx.userId, accountId, type, date: row.date, description: row.description, amountCents: Math.abs(row.cents),
        categoryId: row.categoryId && kinds.get(row.categoryId) === type ? row.categoryId : null,
        importKey: createHash("sha256").update(`${base}|${repeat}`).digest("hex"),
      };
    });
    const imported = await db().transaction(async (tx) => {
      let count = 0;
      for (let i = 0; i < values.length; i += 1000) {
        const inserted = await tx.insert(transactions).values(values.slice(i, i + 1000)).onConflictDoNothing().returning({ id: transactions.id });
        count += inserted.length;
      }
      return count;
    });
    return { imported, duplicates: rows.length - imported };
  },
);

export const saveCategory = action(
  z.object({ id: optionalId, name: name(40), kind: z.enum(["INCOME", "EXPENSE"]), icon: z.string().regex(/^[a-z-]{1,30}$/), color }),
  async ({ id, ...input }, ctx) => {
    if (!id) {
      await db().insert(categories).values({ ...input, userId: ctx.userId });
      return;
    }
    // El tipo no cambia al editar: dejaría ingresos dentro de una categoría de gastos.
    const { kind: _, ...values } = input;
    await db().update(categories).set(values).where(and(eq(categories.userId, ctx.userId), eq(categories.id, id)));
  },
);
