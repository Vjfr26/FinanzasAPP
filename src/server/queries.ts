import "server-only";
import { and, asc, desc, eq, gte, ilike, isNull, lte, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import {
  accounts, apiTokens, budgets, categories, debts, goals, invoiceFiles, invoices, recurringRules, seasons, settings, transactions,
  type Currency, type Scope, type TransactionType,
} from "@/db/schema";
import { addDays, addMonths, endOfMonth, lastMonths, monthOf, startOfMonth, startOfYear, type Day } from "@/lib/finance/dates";
import { buildInsights } from "@/lib/finance/insights";
import { convert, sumIn, type Rates } from "@/lib/finance/money";
import { monthlyEquivalent, nextOccurrence, occurrencesBetween } from "@/lib/finance/recurrence";
import type { Context } from "./context";
import { getRates } from "./fx";

type ScopeFilter = Scope | null;
const num = (value: unknown) => Number(value ?? 0);

// ------------------------------------------------------------------ Cuentas

/**
 * Saldo de cada cuenta al final de cada día pedido.
 * Las inversiones parten de su última valoración; el resto, del saldo inicial.
 */
async function balancesAt(ctx: Context, days: Day[]) {
  const dayList = sql.join(days.map((d) => sql`(${d}::date)`), sql`, `);
  const { rows } = await db().execute<{ id: string; day: string; balance: string }>(sql`
    select a.id, d.day::text as day,
      coalesce(v.value_cents, a.initial_balance_cents)
      + coalesce((select sum(case when t.type = 'INCOME' then t.amount_cents else -t.amount_cents end) from transactions t
          where t.account_id = a.id and t.date <= d.day and (v.date is null or t.date > v.date)), 0)
      + coalesce((select sum(t.to_amount_cents) from transactions t
          where t.to_account_id = a.id and t.date <= d.day and (v.date is null or t.date > v.date)), 0) as balance
    from accounts a
    cross join (values ${dayList}) as d(day)
    left join lateral (select date, value_cents from valuations
      where account_id = a.id and date <= d.day order by date desc limit 1) v on true
    where a.user_id = ${ctx.userId}`);
  const result = new Map<string, Map<string, number>>();
  for (const row of rows) {
    if (!result.has(row.day)) result.set(row.day, new Map());
    result.get(row.day)!.set(row.id, num(row.balance));
  }
  return result;
}

export async function getAccounts(ctx: Context) {
  const [rows, balances, used] = await Promise.all([
    db().select().from(accounts).where(eq(accounts.userId, ctx.userId)).orderBy(asc(accounts.archived), asc(accounts.createdAt)),
    balancesAt(ctx, [ctx.today]),
    db().execute<{ id: string }>(sql`
      select id from accounts a where user_id = ${ctx.userId} and (
        exists (select 1 from transactions t where t.account_id = a.id) or exists (select 1 from transactions t where t.to_account_id = a.id)
        or exists (select 1 from recurring_rules r where r.account_id = a.id))`),
  ]);
  const inUse = new Set(used.rows.map((r) => r.id));
  return rows.map((a) => ({ ...a, balanceCents: balances.get(ctx.today)?.get(a.id) ?? a.initialBalanceCents, inUse: inUse.has(a.id) }));
}
export type AccountView = Awaited<ReturnType<typeof getAccounts>>[number];

export const getCategories = (ctx: Context) =>
  db().select().from(categories).where(eq(categories.userId, ctx.userId)).orderBy(asc(categories.kind), asc(categories.name));

/** Aportado frente a valor actual de cada inversión. */
export async function getInvestments(ctx: Context) {
  const list = (await getAccounts(ctx)).filter((a) => a.type === "INVESTMENT" && !a.archived);
  const { rows } = await db().execute<{ id: string; flows: string; valued_on: string | null }>(sql`
    select a.id,
      coalesce((select sum(case when t.type = 'INCOME' then t.amount_cents else -t.amount_cents end) from transactions t where t.account_id = a.id and t.date <= ${ctx.today}), 0)
      + coalesce((select sum(t.to_amount_cents) from transactions t where t.to_account_id = a.id and t.date <= ${ctx.today}), 0) as flows,
      (select max(date)::text from valuations v where v.account_id = a.id and v.date <= ${ctx.today}) as valued_on
    from accounts a where a.user_id = ${ctx.userId} and a.type = 'INVESTMENT'`);
  const extra = new Map(rows.map((r) => [r.id, r]));
  return list.map((a) => ({ ...a, contributedCents: a.initialBalanceCents + num(extra.get(a.id)?.flows), valuedOn: extra.get(a.id)?.valued_on ?? null }));
}

// -------------------------------------------------------------- Movimientos

export interface TransactionFilters {
  type?: TransactionType;
  accountId?: string;
  categoryId?: string | "none";
  search?: string;
  from?: Day;
  to?: Day;
}

function transactionWhere(ctx: Context, f: TransactionFilters): SQL {
  const conditions: (SQL | undefined)[] = [eq(transactions.userId, ctx.userId)];
  if (f.type) conditions.push(eq(transactions.type, f.type));
  if (f.accountId) conditions.push(or(eq(transactions.accountId, f.accountId), eq(transactions.toAccountId, f.accountId)));
  if (f.categoryId) conditions.push(f.categoryId === "none" ? and(isNull(transactions.categoryId), sql`${transactions.type} <> 'TRANSFER'`) : eq(transactions.categoryId, f.categoryId));
  if (f.search) {
    const pattern = `%${f.search.replace(/[\\%_]/g, "\\$&")}%`;
    conditions.push(or(ilike(transactions.description, pattern), ilike(transactions.notes, pattern)));
  }
  if (f.from) conditions.push(gte(transactions.date, f.from));
  if (f.to) conditions.push(lte(transactions.date, f.to));
  return and(...conditions)!;
}

export const PAGE_SIZE = 50;

export async function getTransactions(ctx: Context, filters: TransactionFilters = {}, page = 1, size = PAGE_SIZE) {
  const where = transactionWhere(ctx, filters);
  const [rows, [{ total }]] = await Promise.all([
    db().select().from(transactions).where(where).orderBy(desc(transactions.date), desc(transactions.createdAt), desc(transactions.id)).limit(size).offset((page - 1) * size),
    db().select({ total: sql<number>`count(*)::int` }).from(transactions).where(where),
  ]);
  return { rows, total, pages: Math.max(1, Math.ceil(total / size)) };
}

// ------------------------------------------------------------------ Totales

interface FlowRow extends Record<string, unknown> {
  month: string;
  type: "INCOME" | "EXPENSE";
  currency: Currency;
  category_id: string | null;
  cents: string;
}

async function flows(ctx: Context, from: Day, to: Day, scope: ScopeFilter) {
  const { rows } = await db().execute<FlowRow>(sql`
    select to_char(t.date, 'YYYY-MM') as month, t.type, a.currency, t.category_id, sum(t.amount_cents) as cents
    from transactions t join accounts a on a.id = t.account_id and a.user_id = t.user_id
    where t.user_id = ${ctx.userId} and t.type <> 'TRANSFER' and t.date between ${from} and ${to}
      ${scope ? sql`and a.scope = ${scope}` : sql``}
    group by 1, 2, 3, 4`);
  return rows.map((r) => ({ month: r.month, type: r.type, currency: r.currency, categoryId: r.category_id, cents: num(r.cents) }));
}
type Flow = Awaited<ReturnType<typeof flows>>[number];

const total = (ctx: Context, rows: Flow[], rates: Rates, type: Flow["type"]) => sumIn(ctx.baseCurrency, rows.filter((r) => r.type === type), rates).cents;

/** Gasto de cada presupuesto en su periodo actual, en la moneda del presupuesto. */
export async function getBudgets(ctx: Context) {
  const [rows, { rates }, spent] = await Promise.all([
    db()
      .select({ budget: budgets, category: categories })
      .from(budgets)
      .innerJoin(categories, and(eq(categories.id, budgets.categoryId), eq(categories.userId, budgets.userId)))
      .where(eq(budgets.userId, ctx.userId))
      .orderBy(asc(categories.name)),
    getRates(),
    flows(ctx, startOfYear(ctx.today), ctx.today, null),
  ]);
  return rows.map(({ budget, category }) => {
    const own = spent.filter((r) => r.type === "EXPENSE" && r.categoryId === budget.categoryId && (budget.period === "YEARLY" || r.month === monthOf(ctx.today)));
    return { ...budget, category, spentCents: sumIn(budget.currency, own, rates).cents };
  });
}
export type BudgetView = Awaited<ReturnType<typeof getBudgets>>[number];

// --------------------------------------------------------------- Recurrentes

export async function getRules(ctx: Context) {
  const [rules, userSeasons] = await Promise.all([
    db().select({ rule: recurringRules, currency: accounts.currency, scope: accounts.scope }).from(recurringRules)
      .innerJoin(accounts, and(eq(accounts.id, recurringRules.accountId), eq(accounts.userId, recurringRules.userId)))
      .where(eq(recurringRules.userId, ctx.userId)).orderBy(desc(recurringRules.active), asc(recurringRules.description)),
    getSeasons(ctx),
  ]);
  return rules.map(({ rule, currency, scope }) => ({
    ...rule,
    currency,
    scope,
    next: rule.active ? (nextOccurrence(rule, ctx.today, userSeasons)?.date ?? null) : null,
    monthlyCents: monthlyEquivalent(rule.amountCents, rule.frequency, rule.interval),
  }));
}
export type RuleView = Awaited<ReturnType<typeof getRules>>[number];

export const getSeasons = (ctx: Context) => db().select().from(seasons).where(eq(seasons.userId, ctx.userId)).orderBy(desc(seasons.startDate));

// ------------------------------------------------- Facturas, deudas y metas

export async function getInvoices(ctx: Context) {
  const rows = await db()
    .select({ invoice: invoices, fileSize: invoiceFiles.size })
    .from(invoices)
    .leftJoin(invoiceFiles, and(eq(invoiceFiles.invoiceId, invoices.id), eq(invoiceFiles.userId, invoices.userId)))
    .where(eq(invoices.userId, ctx.userId))
    .orderBy(sql`${invoices.status} = 'PAID'`, desc(invoices.issueDate))
    .limit(500);
  return rows.map(({ invoice, fileSize }) => ({
    ...invoice,
    hasFile: fileSize !== null,
    overdue: invoice.status === "PENDING" && invoice.dueDate !== null && invoice.dueDate < ctx.today,
  }));
}
export type InvoiceView = Awaited<ReturnType<typeof getInvoices>>[number];

export const getDebts = (ctx: Context) =>
  db().select().from(debts).where(eq(debts.userId, ctx.userId)).orderBy(sql`${debts.balanceCents} = 0`, asc(debts.nextPaymentDate));

export const getGoals = (ctx: Context) => db().select().from(goals).where(eq(goals.userId, ctx.userId)).orderBy(asc(goals.createdAt));

export const getTokens = (ctx: Context) =>
  db().select({ id: apiTokens.id, name: apiTokens.name, hint: apiTokens.hint, lastUsedAt: apiTokens.lastUsedAt, createdAt: apiTokens.createdAt })
    .from(apiTokens).where(eq(apiTokens.userId, ctx.userId)).orderBy(desc(apiTokens.createdAt));

export const wantsReminders = async (ctx: Context) =>
  (await db().select({ value: settings.emailReminders }).from(settings).where(eq(settings.userId, ctx.userId)))[0]?.value ?? false;

export interface Upcoming {
  key: string;
  date: Day;
  title: string;
  cents: number;
  currency: Currency;
  kind: "INCOME" | "EXPENSE";
  source: "Recurrente" | "Factura" | "Cuota";
  href: string;
}

/** Lo que toca cobrar y pagar próximamente. Las facturas vencidas siguen apareciendo hasta pagarlas. */
export async function getUpcoming(ctx: Context, days: number, scope: ScopeFilter = null): Promise<Upcoming[]> {
  const until = addDays(ctx.today, days);
  const [rules, userSeasons, pending, debtRows] = await Promise.all([getRules(ctx), getSeasons(ctx), getInvoices(ctx), getDebts(ctx)]);
  const items: Upcoming[] = rules
    .filter((r) => r.active && (!scope || r.scope === scope))
    .flatMap((r) =>
      occurrencesBetween(r, addDays(ctx.today, 1), until, userSeasons).map((o) => ({
        key: `${r.id}-${o.ruleDate}`, date: o.date, title: r.description, cents: r.amountCents, currency: r.currency, kind: r.type, source: "Recurrente" as const, href: "/servicios",
      })),
    );
  for (const i of pending) {
    const date = i.dueDate ?? i.issueDate;
    if (i.status === "PENDING" && date <= until) items.push({ key: i.id, date, title: i.provider, cents: i.amountCents, currency: i.currency, kind: "EXPENSE", source: "Factura", href: "/facturas" });
  }
  for (const d of debtRows) {
    if (d.balanceCents > 0 && d.nextPaymentDate && d.nextPaymentDate <= until && (!scope || d.scope === scope)) {
      items.push({ key: d.id, date: d.nextPaymentDate, title: d.name, cents: Math.min(d.installmentCents, d.balanceCents), currency: d.currency, kind: "EXPENSE", source: "Cuota", href: "/debts" });
    }
  }
  return items.sort((a, b) => a.date.localeCompare(b.date));
}

// ------------------------------------------------------- Resumen e informes

export async function getReport(ctx: Context, months: number, scope: ScopeFilter) {
  const monthKeys = lastMonths(ctx.today, months);
  const thisMonth = monthOf(ctx.today);
  const monthEnds = monthKeys.map((m) => (m === thisMonth ? ctx.today : endOfMonth(`${m}-01`)));
  // Los avisos comparan con los 3 meses anteriores aunque el informe muestre menos.
  const from = startOfMonth(addMonths(startOfMonth(ctx.today), -Math.max(months - 1, 3)));
  const [rows, { rates, date: ratesDate }, accountRows, balances, debtRows, categoryRows, budgetRows, rules, invoiceRows] = await Promise.all([
    flows(ctx, from, ctx.today, scope), getRates(), getAccounts(ctx), balancesAt(ctx, [...new Set(monthEnds)]), getDebts(ctx),
    getCategories(ctx), getBudgets(ctx), getRules(ctx), getInvoices(ctx),
  ]);
  const base = ctx.baseCurrency;
  const inScope = accountRows.filter((a) => !scope || a.scope === scope);
  const owed = debtRows.filter((d) => !scope || d.scope === scope);
  const assets = sumIn(base, inScope.map((a) => ({ cents: a.balanceCents, currency: a.currency })), rates);
  const liabilities = sumIn(base, owed.map((d) => ({ cents: d.balanceCents, currency: d.currency })), rates);
  const available = sumIn(base, inScope.filter((a) => a.type !== "INVESTMENT").map((a) => ({ cents: a.balanceCents, currency: a.currency })), rates);

  const series = monthKeys.map((month, i) => {
    const own = rows.filter((r) => r.month === month);
    const at = balances.get(monthEnds[i]);
    return {
      month,
      incomeCents: total(ctx, own, rates, "INCOME"),
      expenseCents: total(ctx, own, rates, "EXPENSE"),
      balanceCents: sumIn(base, inScope.map((a) => ({ cents: at?.get(a.id) ?? 0, currency: a.currency })), rates).cents,
    };
  });

  const previousMonths = lastMonths(addMonths(startOfMonth(ctx.today), -1), 3);
  const spentBy = (categoryId: string | null, keys: string[]) =>
    sumIn(base, rows.filter((r) => r.type === "EXPENSE" && r.categoryId === categoryId && keys.includes(r.month)), rates).cents;
  const byCategory = [...categoryRows.filter((c) => c.kind === "EXPENSE"), { id: null, name: "Sin categoría", color: "#94a3b8", icon: "tag" }].map((c) => ({
    id: c.id, name: c.name, color: c.color, icon: c.icon,
    monthCents: spentBy(c.id, [thisMonth]),
    periodCents: spentBy(c.id, monthKeys),
    averageCents: Math.round(spentBy(c.id, previousMonths) / 3),
  }));

  const subscriptions = rules.filter((r) => r.active && r.isSubscription && (!scope || r.scope === scope));
  const current = rows.filter((r) => r.month === thisMonth);
  const incomeCents = total(ctx, current, rates, "INCOME");
  const expenseCents = total(ctx, current, rates, "EXPENSE");
  const missing = [...new Set([...assets.missing, ...liabilities.missing])];

  return {
    incomeCents, expenseCents, series, byCategory, missing, ratesDate,
    usesConversion: [...inScope, ...owed].some((x) => x.currency !== base),
    assetsCents: assets.cents, liabilitiesCents: liabilities.cents, availableCents: available.cents, netWorthCents: assets.cents - liabilities.cents,
    accounts: inScope.filter((a) => !a.archived),
    budgets: budgetRows,
    insights: buildInsights({
      currency: base,
      categories: byCategory.filter((c) => c.id).map((c) => ({ name: c.name, currentCents: c.monthCents, averageCents: c.averageCents })),
      subscriptions: subscriptions.map((s) => ({ name: s.description, monthlyCents: convert(s.monthlyCents, s.currency, base, rates) ?? 0 })),
      budgets: budgetRows.map((b) => ({ category: b.category.name, spentCents: convert(b.spentCents, b.currency, base, rates) ?? 0, limitCents: convert(b.amountCents, b.currency, base, rates) ?? b.amountCents })),
      overdueInvoices: invoiceRows.filter((i) => i.overdue).length,
      incomeCents, expenseCents,
      negativeAccounts: inScope.filter((a) => !a.archived && a.balanceCents < 0 && a.type !== "CREDIT_CARD").map((a) => a.name),
    }),
  };
}
export type Report = Awaited<ReturnType<typeof getReport>>;

/** Última categoría usada con cada descripción, para proponerla al importar un extracto. */
export async function getCategoryHints(ctx: Context): Promise<Record<string, string>> {
  const { rows } = await db().execute<{ key: string; category_id: string }>(sql`
    select distinct on (type, lower(description)) type || ':' || lower(description) as key, category_id
    from transactions where user_id = ${ctx.userId} and category_id is not null
    order by type, lower(description), date desc, created_at desc limit 5000`);
  return Object.fromEntries(rows.map((r) => [r.key, r.category_id]));
}
