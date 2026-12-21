import "server-only";
import { and, eq, isNull, lt, or, sql } from "drizzle-orm";
import { db, type Database } from "@/db";
import { accounts, categories, debts, invoices, recurringRules, seasons, transactions, type TransactionType } from "@/db/schema";
import { addDays, addMonths } from "@/lib/finance/dates";
import { monthlyInterest } from "@/lib/finance/debt";
import { occurrencesBetween } from "@/lib/finance/recurrence";
import { UserError } from "./action";
import type { Context } from "./context";

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

/** Convierte en movimientos reales los cobros recurrentes que ya han vencido. Repetirla no duplica nada. */
export async function postDueRules(ctx: Context): Promise<number> {
  const due = and(
    eq(recurringRules.userId, ctx.userId),
    eq(recurringRules.active, true),
    or(isNull(recurringRules.postedThrough), lt(recurringRules.postedThrough, ctx.today)),
  );
  const [pending] = await db().select({ id: recurringRules.id }).from(recurringRules).where(due).limit(1);
  if (!pending) return 0;

  return db().transaction(async (tx) => {
    // El bloqueo hace esperar a una segunda pestaña, que después ya no encuentra nada pendiente.
    const rules = await tx.select().from(recurringRules).where(due).for("update");
    const userSeasons = await tx.select().from(seasons).where(eq(seasons.userId, ctx.userId));
    const rows = rules.flatMap((rule) =>
      occurrencesBetween(rule, rule.postedThrough ? addDays(rule.postedThrough, 1) : addDays(rule.startDate, -3), ctx.today, userSeasons).map((o) => ({
        userId: ctx.userId,
        date: o.date,
        description: rule.description,
        type: rule.type as TransactionType,
        amountCents: rule.amountCents,
        accountId: rule.accountId,
        categoryId: rule.categoryId,
        ruleId: rule.id,
        ruleDate: o.ruleDate,
      })),
    );
    for (let i = 0; i < rows.length; i += 1000) {
      await tx.insert(transactions).values(rows.slice(i, i + 1000)).onConflictDoNothing();
    }
    await tx.update(recurringRules).set({ postedThrough: ctx.today, updatedAt: sql`${recurringRules.updatedAt}` }).where(due);
    return rows.length;
  });
}

export async function ownAccount(tx: Tx | Database, ctx: Context, accountId: string, field = "accountId") {
  const [account] = await tx.select().from(accounts).where(and(eq(accounts.userId, ctx.userId), eq(accounts.id, accountId)));
  if (!account) throw new UserError("Elige una de tus cuentas.", field);
  return account;
}

export async function checkCategory(tx: Tx | Database, ctx: Context, categoryId: string | null, kind: "INCOME" | "EXPENSE") {
  if (!categoryId) return;
  const [category] = await tx.select({ kind: categories.kind }).from(categories).where(and(eq(categories.userId, ctx.userId), eq(categories.id, categoryId)));
  if (!category) throw new UserError("Elige una de tus categorías.", "categoryId");
  if (category.kind !== kind) {
    throw new UserError(kind === "INCOME" ? "Esa categoría es de gastos." : "Esa categoría es de ingresos.", "categoryId");
  }
}

/** Borra un movimiento y deshace lo que provocó: la factura vuelve a pendiente y la deuda recupera su saldo. */
export async function removeTransaction(ctx: Context, transactionId: string) {
  await db().transaction(async (tx) => {
    const owned = and(eq(transactions.userId, ctx.userId), eq(transactions.id, transactionId));
    const [row] = await tx.select().from(transactions).where(owned).for("update");
    if (!row) throw new UserError("Ese movimiento ya no existe.");
    await tx
      .update(invoices)
      .set({ transactionId: null, status: "PENDING" })
      .where(and(eq(invoices.userId, ctx.userId), eq(invoices.transactionId, transactionId)));
    if (row.debtId) {
      await tx
        .update(debts)
        .set({ balanceCents: sql`${debts.balanceCents} + ${row.debtPrincipalCents}` })
        .where(and(eq(debts.userId, ctx.userId), eq(debts.id, row.debtId)));
    }
    await tx.delete(transactions).where(owned);
  });
}

export async function payInvoice(ctx: Context, input: { invoiceId: string; accountId: string; categoryId: string | null; date: string; amountCents: number | null }) {
  await db().transaction(async (tx) => {
    const owned = and(eq(invoices.userId, ctx.userId), eq(invoices.id, input.invoiceId));
    const [invoice] = await tx.select().from(invoices).where(owned).for("update");
    if (!invoice) throw new UserError("Esa factura ya no existe.");
    if (invoice.status === "PAID") throw new UserError("Esa factura ya está pagada.");
    const account = await ownAccount(tx, ctx, input.accountId);
    await checkCategory(tx, ctx, input.categoryId, "EXPENSE");
    if (account.currency !== invoice.currency && input.amountCents === null) {
      throw new UserError(`La factura está en ${invoice.currency} y la cuenta en ${account.currency}. Escribe cuánto se ha cargado.`, "amount");
    }
    const [payment] = await tx
      .insert(transactions)
      .values({
        userId: ctx.userId,
        date: input.date,
        description: `${invoice.provider} · factura ${invoice.number}`.slice(0, 200),
        type: "EXPENSE",
        amountCents: input.amountCents ?? invoice.amountCents,
        accountId: input.accountId,
        categoryId: input.categoryId,
      })
      .returning({ id: transactions.id });
    await tx.update(invoices).set({ status: "PAID", transactionId: payment.id }).where(owned);
  });
}

export async function payDebt(ctx: Context, input: { debtId: string; accountId: string; categoryId: string | null; date: string; amountCents: number; interestCents: number | null }) {
  await db().transaction(async (tx) => {
    const owned = and(eq(debts.userId, ctx.userId), eq(debts.id, input.debtId));
    const [debt] = await tx.select().from(debts).where(owned).for("update");
    if (!debt) throw new UserError("Esa deuda ya no existe.");
    if (debt.balanceCents === 0) throw new UserError("Esta deuda ya está saldada.");
    const account = await ownAccount(tx, ctx, input.accountId);
    if (account.currency !== debt.currency) throw new UserError(`Elige una cuenta en ${debt.currency}.`, "accountId");
    await checkCategory(tx, ctx, input.categoryId, "EXPENSE");
    const interest = input.interestCents ?? Math.min(input.amountCents, monthlyInterest(debt.balanceCents, debt.annualRateBps));
    if (interest > input.amountCents) throw new UserError("Los intereses no pueden superar el pago.", "interest");
    const principal = input.amountCents - interest;
    if (principal > debt.balanceCents) throw new UserError("El pago es mayor que lo que queda por pagar.", "amount");
    const balance = debt.balanceCents - principal;
    await tx.insert(transactions).values({
      userId: ctx.userId,
      date: input.date,
      description: `Pago de ${debt.name}`.slice(0, 200),
      notes: interest > 0 ? `Incluye intereses: ${(interest / 100).toFixed(2).replace(".", ",")} ${debt.currency}` : null,
      type: "EXPENSE",
      amountCents: input.amountCents,
      accountId: input.accountId,
      categoryId: input.categoryId,
      debtId: debt.id,
      debtPrincipalCents: principal,
    });
    await tx
      .update(debts)
      .set({ balanceCents: balance, nextPaymentDate: balance === 0 ? null : debt.nextPaymentDate && addMonths(debt.nextPaymentDate, 1) })
      .where(owned);
  });
}
