"use server";

import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { budgets, categories, debts, goals, recurringRules, seasons, transactions } from "@/db/schema";
import { addDays } from "@/lib/finance/dates";
import { action, UserError } from "../action";
import { checkbox, color, currency, day, id, integer, money, name, optionalDay, optionalId, optionalText, positiveMoney, scope } from "../fields";
import { checkCategory, ownAccount, payDebt, postDueRules } from "../ledger";

// --------------------------------------------------------------- Categorías

export const deleteCategory = action(z.object({ id }), async ({ id }, ctx) => {
  await db().transaction(async (tx) => {
    // Los movimientos se conservan y quedan "sin categoría".
    await tx.update(transactions).set({ categoryId: null }).where(and(eq(transactions.userId, ctx.userId), eq(transactions.categoryId, id)));
    await tx.update(recurringRules).set({ categoryId: null }).where(and(eq(recurringRules.userId, ctx.userId), eq(recurringRules.categoryId, id)));
    await tx.delete(categories).where(and(eq(categories.userId, ctx.userId), eq(categories.id, id)));
  });
});

// -------------------------------------------------------------- Recurrentes

export const saveRule = action(
  z
    .object({
      id: optionalId,
      description: name(200),
      amount: positiveMoney,
      type: z.enum(["INCOME", "EXPENSE"]),
      accountId: id,
      categoryId: optionalId,
      isSubscription: checkbox,
      frequency: z.enum(["DAILY", "WEEKLY", "MONTHLY", "YEARLY"]),
      interval: integer(1, 365),
      startDate: day,
      endDate: optionalDay,
      weekendAdjustment: z.enum(["NONE", "PREVIOUS_FRIDAY", "NEXT_MONDAY"]),
      onlyInSeason: checkbox,
      includePast: checkbox,
    })
    .refine((v) => !v.endDate || v.endDate >= v.startDate, { path: ["endDate"], message: "El final debe ser posterior al inicio." })
    .refine((v) => v.startDate >= "2000-01-01", { path: ["startDate"], message: "Elige una fecha a partir del año 2000." }),
  async ({ id, amount, includePast, ...input }, ctx) => {
    await ownAccount(db(), ctx, input.accountId);
    await checkCategory(db(), ctx, input.categoryId, input.type);
    const values = { ...input, isSubscription: input.type === "EXPENSE" && input.isSubscription, amountCents: amount };
    if (id) {
      await db().update(recurringRules).set(values).where(and(eq(recurringRules.userId, ctx.userId), eq(recurringRules.id, id)));
    } else {
      // Por defecto solo cuenta desde hoy; con "incluir anteriores" también registra los pagos pasados.
      await db().insert(recurringRules).values({ ...values, userId: ctx.userId, postedThrough: includePast ? null : addDays(ctx.today, -1) });
    }
    await postDueRules(ctx);
  },
);

export const setRuleActive = action(z.object({ id, active: z.boolean() }), async ({ id, active }, ctx) => {
  const owned = and(eq(recurringRules.userId, ctx.userId), eq(recurringRules.id, id));
  // Al reanudar no se cobran de golpe los meses en pausa.
  await db().update(recurringRules).set(active ? { active, postedThrough: addDays(ctx.today, -1) } : { active }).where(owned);
  if (active) await postDueRules(ctx);
});

export const deleteRule = action(z.object({ id }), async ({ id }, ctx) => {
  await db().transaction(async (tx) => {
    await tx.update(transactions).set({ ruleId: null, ruleDate: null }).where(and(eq(transactions.userId, ctx.userId), eq(transactions.ruleId, id)));
    await tx.delete(recurringRules).where(and(eq(recurringRules.userId, ctx.userId), eq(recurringRules.id, id)));
  });
});

export const saveSeason = action(
  z
    .object({ id: optionalId, name: name(), startDate: day, endDate: day })
    .refine((v) => v.endDate >= v.startDate, { path: ["endDate"], message: "El final debe ser posterior al inicio." }),
  async ({ id, ...values }, ctx) => {
    if (id) await db().update(seasons).set(values).where(and(eq(seasons.userId, ctx.userId), eq(seasons.id, id)));
    else await db().insert(seasons).values({ ...values, userId: ctx.userId });
  },
);

export const deleteSeason = action(z.object({ id }), async ({ id }, ctx) => {
  await db().delete(seasons).where(and(eq(seasons.userId, ctx.userId), eq(seasons.id, id)));
});

// ------------------------------------------------------------- Presupuestos

export const saveBudget = action(
  z.object({ id: optionalId, categoryId: id, period: z.enum(["MONTHLY", "YEARLY"]), amount: positiveMoney }),
  async ({ id, amount, ...input }, ctx) => {
    await checkCategory(db(), ctx, input.categoryId, "EXPENSE");
    const values = { ...input, amountCents: amount, currency: ctx.baseCurrency };
    if (id) await db().update(budgets).set(values).where(and(eq(budgets.userId, ctx.userId), eq(budgets.id, id)));
    else await db().insert(budgets).values({ ...values, userId: ctx.userId });
  },
);

export const deleteBudget = action(z.object({ id }), async ({ id }, ctx) => {
  await db().delete(budgets).where(and(eq(budgets.userId, ctx.userId), eq(budgets.id, id)));
});

// -------------------------------------------------------------------- Metas

export const saveGoal = action(
  z.object({ id: optionalId, name: name(), target: positiveMoney, saved: money.refine((v) => v >= 0, "No puede ser negativo."), currency, targetDate: optionalDay, color }),
  async ({ id, target, saved, ...input }, ctx) => {
    const values = { ...input, targetCents: target, savedCents: saved };
    if (id) await db().update(goals).set(values).where(and(eq(goals.userId, ctx.userId), eq(goals.id, id)));
    else await db().insert(goals).values({ ...values, userId: ctx.userId });
  },
);

/** Importe positivo para aportar, negativo para retirar. */
export const contributeToGoal = action(
  z.object({ id, amount: money.refine((v) => v !== 0, "Escribe un importe distinto de 0.") }),
  async ({ id, amount }, ctx) => {
    const changed = await db()
      .update(goals)
      .set({ savedCents: sql`${goals.savedCents} + ${amount}` })
      .where(and(eq(goals.userId, ctx.userId), eq(goals.id, id), sql`${goals.savedCents} + ${amount} >= 0`))
      .returning({ id: goals.id });
    if (changed.length === 0) throw new UserError("No puedes retirar más de lo que has ahorrado.", "amount");
  },
);

export const deleteGoal = action(z.object({ id }), async ({ id }, ctx) => {
  await db().delete(goals).where(and(eq(goals.userId, ctx.userId), eq(goals.id, id)));
});

// ------------------------------------------------------------------- Deudas

const rate = z
  .string()
  .trim()
  .transform((text) => text.replace("%", "").replace(",", ".").trim() || "0")
  .refine((text) => /^\d{1,3}(\.\d{1,2})?$/.test(text) && Number(text) <= 200, "Escribe un porcentaje, por ejemplo 4,75.")
  .transform((text) => Math.round(Number(text) * 100));

export const saveDebt = action(
  z
    .object({
      id: optionalId, name: name(), lender: optionalText(80), kind: z.enum(["LOAN", "FINANCING", "CARD", "PERSONAL"]), scope, currency,
      principal: positiveMoney, balance: money.refine((v) => v >= 0, "No puede ser negativo."), rate, installment: positiveMoney, nextPaymentDate: optionalDay,
    })
    .refine((v) => v.balance <= v.principal, { path: ["balance"], message: "Lo pendiente no puede superar el importe inicial." }),
  async ({ id, principal, balance, rate, installment, ...input }, ctx) => {
    const values = { ...input, principalCents: principal, balanceCents: balance, annualRateBps: rate, installmentCents: installment };
    if (!id) {
      await db().insert(debts).values({ ...values, userId: ctx.userId });
      return;
    }
    await db().transaction(async (tx) => {
      const owned = and(eq(debts.userId, ctx.userId), eq(debts.id, id));
      const [current] = await tx.select({ currency: debts.currency }).from(debts).where(owned).for("update");
      if (!current) throw new UserError("Esa deuda ya no existe.");
      if (current.currency !== input.currency) {
        const [paid] = await tx.select({ id: transactions.id }).from(transactions).where(and(eq(transactions.userId, ctx.userId), eq(transactions.debtId, id))).limit(1);
        if (paid) throw new UserError("No se puede cambiar la moneda de una deuda con pagos registrados.", "currency");
      }
      await tx.update(debts).set(values).where(owned);
    });
  },
);

export const registerDebtPayment = action(
  z.object({
    debtId: id, accountId: id, categoryId: optionalId, date: day, amount: positiveMoney,
    interest: z.union([z.literal("").transform(() => null), money.refine((v) => v >= 0, "No puede ser negativo.")]).nullish().transform((v) => v ?? null),
  }),
  ({ amount, interest, ...input }, ctx) => payDebt(ctx, { ...input, amountCents: amount, interestCents: interest }),
);

export const deleteDebt = action(z.object({ id }), async ({ id }, ctx) => {
  await db().transaction(async (tx) => {
    // Los pagos ya hechos siguen siendo gastos reales.
    await tx.update(transactions).set({ debtId: null, debtPrincipalCents: null }).where(and(eq(transactions.userId, ctx.userId), eq(transactions.debtId, id)));
    await tx.delete(debts).where(and(eq(debts.userId, ctx.userId), eq(debts.id, id)));
  });
});
