import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Context } from "@/server/context";
import { prepareTestDatabase } from "./setup";

let current: Context | null = null;
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/server/context", () => ({ getContext: async () => current }));
vi.mock("@/server/fx", () => ({ getRates: async () => ({ rates: { USD: 1.1, MXN: 20 }, date: "2026-12-18" }) }));

await prepareTestDatabase();
const { db } = await import("@/db");
const s = await import("@/db/schema");
const A = await import("@/server/actions/accounts");
const T = await import("@/server/actions/transactions");
const P = await import("@/server/actions/planning");
const I = await import("@/server/actions/invoices");
const S = await import("@/server/actions/settings");
const Q = await import("@/server/queries");
const L = await import("@/server/ledger");
const { upsertInvoices } = await import("@/server/invoices");
const { withinLimit } = await import("@/lib/limits");

const context = (userId: string): Context => ({ userId, baseCurrency: "EUR", timeZone: "Europe/Lisbon", today: "2026-12-19", onboarded: true });
const ana = context("ana");
const luis = context("luis");
const as = async <R>(ctx: Context | null, run: () => Promise<R>) => {
  current = ctx;
  return run();
};
const ok = <T,>(result: { ok: boolean; data?: T; error?: string }) => {
  expect(result, result.error).toMatchObject({ ok: true });
  return result.data as T;
};
const account = { name: "Banco", type: "BANK", currency: "EUR", scope: "PERSONAL", initialBalance: "100,00", color: "#4f46e5" } as const;
const tx = (accountId: string, extra: object = {}) => ({ type: "EXPENSE" as const, date: "2026-12-10", description: "Compra", amount: "10,00", accountId, ...extra });
const balances = async (ctx: Context) => Object.fromEntries((await Q.getAccounts(ctx)).map((a) => [a.name, a.balanceCents]));

async function newAccount(ctx: Context, extra: object = {}) {
  ok(await as(ctx, () => A.saveAccount({ ...account, ...extra })));
  const rows = await db().select().from(s.accounts).where(eq(s.accounts.userId, ctx.userId));
  return rows.at(-1)!.id;
}
async function newCategory(ctx: Context, kind: "INCOME" | "EXPENSE" = "EXPENSE", name = "Comida") {
  ok(await as(ctx, () => T.saveCategory({ name, kind, icon: "cart", color: "#16a34a" })));
  return (await Q.getCategories(ctx)).find((c) => c.name === name)!.id;
}

beforeEach(async () => {
  await db().delete(s.user);
  await db().insert(s.user).values([{ id: "ana", name: "Ana", email: "ana@example.test" }, { id: "luis", name: "Luis", email: "luis@example.test" }]);
  await db().insert(s.settings).values([{ userId: "ana" }, { userId: "luis" }]);
});

describe("aislamiento entre personas", () => {
  let acc: string, cat: string, t: string, inv: string, debt: string, goal: string, rule: string, budget: string, season: string, mine: string;
  beforeEach(async () => {
    acc = await newAccount(ana);
    cat = await newCategory(ana);
    mine = await newAccount(luis, { name: "De Luis" });
    await as(ana, async () => {
      ok(await T.saveTransaction(tx(acc, { categoryId: cat })));
      ok(await I.saveInvoice({ provider: "MEO", number: "F1", issueDate: "2026-12-01", dueDate: "2026-12-30", amount: "30", currency: "EUR" }));
      ok(await P.saveDebt({ name: "Coche", kind: "LOAN", scope: "PERSONAL", currency: "EUR", principal: "1000", balance: "1000", rate: "6", installment: "100", nextPaymentDate: "2026-12-31" }));
      ok(await P.saveGoal({ name: "Viaje", target: "500", saved: "50", currency: "EUR", color: "#4f46e5" }));
      ok(await P.saveRule({ description: "Netflix", amount: "12,99", type: "EXPENSE", accountId: acc, frequency: "MONTHLY", interval: 1, startDate: "2027-01-01", weekendAdjustment: "NONE" }));
      ok(await P.saveBudget({ categoryId: cat, period: "MONTHLY", amount: "200" }));
      ok(await P.saveSeason({ name: "Verano", startDate: "2026-06-01", endDate: "2026-09-01" }));
    });
    const first = async (table: typeof s.transactions | typeof s.invoices | typeof s.debts | typeof s.goals | typeof s.recurringRules | typeof s.budgets | typeof s.seasons) =>
      (await db().select({ id: table.id }).from(table))[0].id;
    [t, inv, debt, goal, rule, budget, season] = await Promise.all([first(s.transactions), first(s.invoices), first(s.debts), first(s.goals), first(s.recurringRules), first(s.budgets), first(s.seasons)]);
  });

  const snapshot = async () =>
    JSON.stringify(await Promise.all([s.accounts, s.categories, s.transactions, s.invoices, s.debts, s.goals, s.recurringRules, s.budgets, s.seasons, s.valuations].map((table) => db().select().from(table).where(eq(table.userId, "ana")))));

  it("Luis no puede leer nada de Ana", async () => {
    const seen = await Promise.all([Q.getTransactions(luis).then((r) => r.rows), Q.getCategories(luis), Q.getInvoices(luis), Q.getDebts(luis), Q.getGoals(luis), Q.getRules(luis), Q.getBudgets(luis), Q.getSeasons(luis), Q.getUpcoming(luis, 60)]);
    expect(seen.flat()).toEqual([]);
    expect((await Q.getAccounts(luis)).map((a) => a.name)).toEqual(["De Luis"]);
    expect((await Q.getTransactions(luis, { accountId: acc })).total).toBe(0);
    expect((await Q.getReport(luis, 6, null)).netWorthCents).toBe(10000);
  });

  it("Luis no puede modificar, borrar ni usar nada de Ana con ninguna acción", async () => {
    const before = await snapshot();
    const attempts = await as(luis, async () => [
      await A.saveAccount({ ...account, id: acc, name: "Robada" }), await A.setAccountArchived({ id: acc, archived: true }), await A.deleteAccount({ id: acc }),
      await A.saveValuation({ accountId: acc, date: "2026-12-01", value: "1" }),
      await T.saveTransaction(tx(acc)), await T.saveTransaction(tx(mine, { id: t })), await T.saveTransaction(tx(mine, { categoryId: cat })),
      await T.saveTransaction(tx(mine, { type: "TRANSFER", toAccountId: acc })), await T.saveTransaction(tx(acc, { type: "TRANSFER", toAccountId: mine })),
      await T.deleteTransaction({ id: t }), await T.importTransactions({ accountId: acc, rows: [{ date: "2026-12-01", description: "x", cents: -1 }] }),
      await T.saveCategory({ id: cat, name: "Robada", kind: "EXPENSE", icon: "cart", color: "#000000" }), await P.deleteCategory({ id: cat }),
      await P.saveRule({ id: rule, description: "Robada", amount: "1", type: "EXPENSE", accountId: mine, frequency: "MONTHLY", interval: 1, startDate: "2026-01-01", weekendAdjustment: "NONE" }),
      await P.saveRule({ description: "x", amount: "1", type: "EXPENSE", accountId: acc, frequency: "MONTHLY", interval: 1, startDate: "2026-01-01", weekendAdjustment: "NONE" }),
      await P.setRuleActive({ id: rule, active: false }), await P.deleteRule({ id: rule }),
      await P.saveSeason({ id: season, name: "Robada", startDate: "2026-01-01", endDate: "2026-01-02" }), await P.deleteSeason({ id: season }),
      await P.saveBudget({ id: budget, categoryId: cat, period: "MONTHLY", amount: "1" }), await P.saveBudget({ categoryId: cat, period: "YEARLY", amount: "1" }), await P.deleteBudget({ id: budget }),
      await P.saveGoal({ id: goal, name: "Robada", target: "1", saved: "0", currency: "EUR", color: "#000000" }), await P.contributeToGoal({ id: goal, amount: "-50" }), await P.deleteGoal({ id: goal }),
      await P.saveDebt({ id: debt, name: "Robada", kind: "LOAN", scope: "PERSONAL", currency: "EUR", principal: "1", balance: "1", rate: "0", installment: "1" }),
      await P.registerDebtPayment({ debtId: debt, accountId: mine, date: "2026-12-19", amount: "10" }), await P.deleteDebt({ id: debt }),
      await I.saveInvoice({ id: inv, provider: "Robada", number: "1", issueDate: "2026-12-01", amount: "1", currency: "EUR" }),
      await I.registerInvoicePayment({ invoiceId: inv, accountId: mine, date: "2026-12-19" }), await I.setInvoicePaid({ id: inv, paid: true }), await I.deleteInvoice({ id: inv }),
    ]);
    expect(attempts).toHaveLength(32);
    expect(await snapshot()).toBe(before);
    expect((await Q.getTransactions(luis)).total).toBe(0);
  });

  it("la propia base de datos rechaza enlazar datos de dos personas", async () => {
    await expect(db().insert(s.transactions).values({ userId: "luis", date: "2026-12-01", description: "x", type: "EXPENSE", amountCents: 1, accountId: acc })).rejects.toThrow();
    await expect(db().insert(s.valuations).values({ userId: "luis", accountId: acc, date: "2026-12-01", valueCents: 1 })).rejects.toThrow();
    await expect(db().insert(s.invoiceFiles).values({ userId: "luis", invoiceId: inv, size: 1, content: Buffer.from("x") })).rejects.toThrow();
  });

  it("sin sesión no se ejecuta nada", async () => {
    expect(await as(null, () => T.deleteTransaction({ id: t }))).toMatchObject({ ok: false });
    expect((await Q.getTransactions(ana)).total).toBe(1);
  });

  it("borrar la cuenta de una persona elimina todos sus datos y respeta los demás", async () => {
    await db().delete(s.user).where(eq(s.user.id, "ana"));
    expect(await snapshot()).toBe(JSON.stringify(Array(10).fill([])));
    expect(await balances(luis)).toEqual({ "De Luis": 10000 });
  });
});

describe("saldos y movimientos", () => {
  it("ingresos, gastos y transferencias cuadran, también entre monedas", async () => {
    const bank = await newAccount(ana);
    const cash = await newAccount(ana, { name: "Efectivo", type: "CASH", initialBalance: "0" });
    const usd = await newAccount(ana, { name: "Dólares", currency: "USD", initialBalance: "0" });
    await as(ana, async () => {
      ok(await T.saveTransaction(tx(bank, { type: "INCOME", amount: "1.500,00" })));
      ok(await T.saveTransaction(tx(bank, { amount: "0,10" })));
      ok(await T.saveTransaction(tx(bank, { amount: "0.20" })));
      ok(await T.saveTransaction(tx(bank, { type: "TRANSFER", toAccountId: cash, amount: "50" })));
      ok(await T.saveTransaction(tx(bank, { date: "2027-01-05", amount: "999" }))); // futuro: aún no cuenta
      expect(await T.saveTransaction(tx(bank, { type: "TRANSFER", toAccountId: usd, amount: "100" }))).toMatchObject({ ok: false, fields: { toAmount: expect.any(String) } });
      ok(await T.saveTransaction(tx(bank, { type: "TRANSFER", toAccountId: usd, amount: "100", toAmount: "110" })));
    });
    expect(await balances(ana)).toEqual({ Banco: 144970, Efectivo: 5000, Dólares: 11000 });
    const report = await Q.getReport(ana, 6, null);
    expect(report).toMatchObject({ incomeCents: 150000, expenseCents: 30, netWorthCents: 144970 + 5000 + 10000, missing: [] });
    expect(report.series.at(-1)).toMatchObject({ month: "2026-12", incomeCents: 150000, expenseCents: 30, balanceCents: 159970 });
  });

  it("rechaza importes vacíos, cero, negativos y categorías del tipo equivocado", async () => {
    const bank = await newAccount(ana);
    const income = await newCategory(ana, "INCOME", "Sueldo");
    await as(ana, async () => {
      for (const amount of ["", "0", "-5", "abc"]) expect(await T.saveTransaction(tx(bank, { amount }))).toMatchObject({ ok: false, fields: { amount: expect.any(String) } });
      expect(await T.saveTransaction(tx(bank, { categoryId: income }))).toMatchObject({ ok: false });
      expect(await T.saveTransaction(tx(bank, { date: "Fatura" }))).toMatchObject({ ok: false });
      expect(await T.saveTransaction(tx(bank, { type: "TRANSFER", toAccountId: bank }))).toMatchObject({ ok: false });
    });
  });

  it("no borra cuentas con movimientos, pero sí permite archivarlas", async () => {
    const bank = await newAccount(ana);
    await as(ana, async () => {
      ok(await T.saveTransaction(tx(bank)));
      expect(await A.deleteAccount({ id: bank })).toMatchObject({ ok: false });
      expect(await A.saveAccount({ ...account, id: bank, currency: "USD" })).toMatchObject({ ok: false });
      ok(await A.setAccountArchived({ id: bank, archived: true }));
    });
    expect(await balances(ana)).toEqual({ Banco: 9000 });
  });

  it("importar dos veces el mismo extracto no duplica, pero respeta líneas iguales", async () => {
    const bank = await newAccount(ana);
    const rows = [{ date: "2026-12-01", description: "Café", cents: -120 }, { date: "2026-12-01", description: "Café", cents: -120 }, { date: "2026-12-02", description: "Nómina", cents: 100000 }];
    await as(ana, async () => {
      expect(ok(await T.importTransactions({ accountId: bank, rows }))).toEqual({ imported: 3, duplicates: 0 });
      expect(ok(await T.importTransactions({ accountId: bank, rows }))).toEqual({ imported: 0, duplicates: 3 });
    });
    expect(await balances(ana)).toEqual({ Banco: 109760 });
  });

  it("las inversiones usan su valoración y no confunden aportar con ganar", async () => {
    const bank = await newAccount(ana);
    const fund = await newAccount(ana, { name: "Fondo", type: "INVESTMENT", initialBalance: "0" });
    await as(ana, async () => {
      ok(await T.saveTransaction(tx(bank, { type: "TRANSFER", toAccountId: fund, amount: "50", date: "2026-11-01" })));
      ok(await A.saveValuation({ accountId: fund, date: "2026-12-01", value: "60" }));
      ok(await T.saveTransaction(tx(bank, { type: "TRANSFER", toAccountId: fund, amount: "10", date: "2026-12-05" })));
    });
    expect((await Q.getInvestments(ana))[0]).toMatchObject({ balanceCents: 7000, contributedCents: 6000, valuedOn: "2026-12-01" });
  });
});

describe("recurrentes, facturas y deudas", () => {
  const rule = (accountId: string, extra: object = {}) => ({
    description: "Alquiler", amount: "500", type: "EXPENSE" as const, accountId, frequency: "MONTHLY" as const, interval: 1, startDate: "2026-08-31", weekendAdjustment: "NONE" as const, ...extra,
  });

  it("registra los pagos vencidos una sola vez, aunque se abran varias pestañas", async () => {
    const bank = await newAccount(ana);
    ok(await as(ana, () => P.saveRule(rule(bank, { includePast: true }))));
    expect((await Q.getTransactions(ana)).rows.map((r) => r.date)).toEqual(["2026-11-30", "2026-10-31", "2026-09-30", "2026-08-31"]);
    const later = { ...ana, today: "2027-02-28" };
    await Promise.all(Array.from({ length: 8 }, () => L.postDueRules(later)));
    expect((await Q.getTransactions(ana)).total).toBe(7);
  });

  it("lo que se borra no reaparece y la pausa no acumula cobros", async () => {
    const bank = await newAccount(ana);
    ok(await as(ana, () => P.saveRule(rule(bank, { includePast: true }))));
    const { rows } = await Q.getTransactions(ana);
    const [{ id }] = await db().select().from(s.recurringRules);
    ok(await as(ana, () => T.deleteTransaction({ id: rows[0].id })));
    await L.postDueRules({ ...ana, today: "2026-12-20" });
    expect((await Q.getTransactions(ana)).total).toBe(3);
    ok(await as(ana, () => P.setRuleActive({ id, active: false })));
    ok(await as({ ...ana, today: "2027-06-15" }, () => P.setRuleActive({ id, active: true })));
    expect((await Q.getTransactions(ana)).total).toBe(3);
  });

  it("por defecto no rellena el pasado", async () => {
    const bank = await newAccount(ana);
    ok(await as(ana, () => P.saveRule(rule(bank))));
    expect((await Q.getTransactions(ana)).total).toBe(0);
    expect((await Q.getUpcoming(ana, 30)).map((u) => [u.title, u.date])).toEqual([["Alquiler", "2026-12-31"]]);
  });

  it("pagar una factura crea el gasto; borrarlo la devuelve a pendiente", async () => {
    const bank = await newAccount(ana);
    await as(ana, async () => {
      ok(await I.saveInvoice({ provider: "Águas", number: "1", issueDate: "2026-12-01", dueDate: "2026-12-10", amount: "45.30", currency: "EUR" }));
      const [invoice] = await Q.getInvoices(ana);
      expect(invoice).toMatchObject({ amountCents: 4530, overdue: true });
      ok(await I.registerInvoicePayment({ invoiceId: invoice.id, accountId: bank, date: "2026-12-19" }));
      expect(await I.registerInvoicePayment({ invoiceId: invoice.id, accountId: bank, date: "2026-12-19" })).toMatchObject({ ok: false });
      expect(await balances(ana)).toEqual({ Banco: 5470 });
      ok(await T.deleteTransaction({ id: (await Q.getTransactions(ana)).rows[0].id }));
      expect((await Q.getInvoices(ana))[0].status).toBe("PENDING");
      expect(await balances(ana)).toEqual({ Banco: 10000 });
    });
  });

  it("solo acepta PDF de verdad", async () => {
    const base = { provider: "X", number: "1", issueDate: "2026-12-01", amount: "1", currency: "EUR" as const };
    await as(ana, async () => {
      expect(await I.saveInvoice({ ...base, file: new File(["<script>"], "factura.pdf", { type: "application/pdf" }) })).toMatchObject({ ok: false, fields: { file: expect.any(String) } });
      ok(await I.saveInvoice({ ...base, file: new File(["%PDF-1.7 prueba"], "f.pdf") }));
    });
    expect((await Q.getInvoices(ana))[0].hasFile).toBe(true);
  });

  it("el pago de una deuda separa intereses y se puede deshacer", async () => {
    const bank = await newAccount(ana, { initialBalance: "1000" });
    await as(ana, async () => {
      ok(await P.saveDebt({ name: "Coche", kind: "LOAN", scope: "PERSONAL", currency: "EUR", principal: "12000", balance: "12000", rate: "6", installment: "300", nextPaymentDate: "2026-12-31" }));
      const [debt] = await Q.getDebts(ana);
      ok(await P.registerDebtPayment({ debtId: debt.id, accountId: bank, date: "2026-12-19", amount: "300" }));
      expect((await Q.getDebts(ana))[0]).toMatchObject({ balanceCents: 1200000 - 24000, nextPaymentDate: "2027-01-31" });
      expect(await balances(ana)).toEqual({ Banco: 70000 });
      ok(await T.deleteTransaction({ id: (await Q.getTransactions(ana)).rows[0].id }));
      expect((await Q.getDebts(ana))[0].balanceCents).toBe(1200000);
    });
  });

  it("la API actualiza facturas sin despagar las pagadas", async () => {
    const invoice = { provider: "MEO", number: "9", issueDate: "2026-12-01", dueDate: null, amountCents: 3000, currency: "EUR" as const, status: "PENDING" as const, file: null };
    expect(await upsertInvoices("ana", [invoice])).toEqual({ created: 1, updated: 0 });
    expect(await upsertInvoices("ana", [{ ...invoice, status: "PAID" }])).toEqual({ created: 0, updated: 1 });
    expect(await upsertInvoices("ana", [invoice])).toEqual({ created: 0, updated: 1 });
    expect((await Q.getInvoices(ana)).map((i) => i.status)).toEqual(["PAID"]);
    expect(await Q.getInvoices(luis)).toEqual([]);
  });
});

describe("cuenta nueva y límites", () => {
  it("el alta inicial es idempotente", async () => {
    const input = { baseCurrency: "EUR" as const, timeZone: "Europe/Lisbon", accountName: "Mi banco", accountType: "BANK" as const, balance: "1.000,50" };
    await as(ana, async () => {
      ok(await S.completeOnboarding(input));
      ok(await S.completeOnboarding(input));
    });
    expect(await balances(ana)).toEqual({ "Mi banco": 100050 });
    expect((await Q.getCategories(ana)).length).toBe(14);
  });

  it("guarda solo el hash de las claves de API", async () => {
    const token = ok(await as(ana, () => S.createToken({ name: "Scraper" })));
    expect(token).toMatch(/^fin_[\w-]{43}$/);
    expect(JSON.stringify(await db().select().from(s.apiTokens))).not.toContain(token.slice(4, -4));
  });

  it("el límite de intentos aguanta peticiones simultáneas", async () => {
    const results = await Promise.all(Array.from({ length: 20 }, () => withinLimit("prueba", 5, 60)));
    expect(results.filter(Boolean)).toHaveLength(5);
  });
});
