import { describe, expect, it } from "vitest";
import { addMonths, isDay, lastMonths, today } from "@/lib/finance/dates";
import { monthlyInterest, projectDebt } from "@/lib/finance/debt";
import { buildInsights, type InsightInput } from "@/lib/finance/insights";
import { centsToInput, convert, formatMoney, parseMoney, sumIn } from "@/lib/finance/money";
import { monthlyEquivalent, nextOccurrence, occurrencesBetween, type Schedule } from "@/lib/finance/recurrence";
import { decodeText, readStatement, statementRows, toCsv } from "@/lib/finance/statement";

describe("dinero", () => {
  it.each([
    ["1.234,56 €", 123456], ["1,234.56", 123456], ["45.30 €", 4530], ["45,3", 4530], ["12", 1200], ["12.5", 1250],
    ["1.234", 123400], ["1.234.567,89", 123456789], ["-12,00", -1200], ["12,00-", -1200], ["(12,00)", -1200], ["+3", 300], ["0,1", 10], ["R$ 10,00", 1000],
  ])("lee %s", (text, cents) => expect(parseMoney(text)).toBe(cents));
  it.each(["", "abc", "12,345,6", "1.2.3", "12,3456", "1e5", "NaN", "Infinity", "--5", "99999999999999999"])("rechaza %s sin inventar un 0", (text) =>
    expect(parseMoney(text)).toBeNull());
  it("ida y vuelta al editar", () => {
    for (const cents of [0, 5, 123456, -7, -100050]) expect(parseMoney(centsToInput(cents))).toBe(cents);
  });
  it("formatea en español", () => expect(formatMoney(123456, "EUR")).toMatch(/^1\.234,56\s€$/));
  it("no suma monedas distintas sin convertir", () => {
    const amounts = [{ cents: 10000, currency: "EUR" as const }, { cents: 100000, currency: "MXN" as const }];
    expect(sumIn("EUR", amounts, { MXN: 20 })).toEqual({ cents: 15000, missing: [] });
    expect(sumIn("EUR", amounts, {})).toEqual({ cents: 10000, missing: ["MXN"] });
    expect(convert(11000, "USD", "GBP", { USD: 1.1, GBP: 0.85 })).toBe(8500);
  });
});

describe("fechas", () => {
  it("no desborda el mes", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2028-01-31", 1)).toBe("2028-02-29");
    expect(addMonths("2026-01-15", -1)).toBe("2025-12-15");
  });
  it("valida fechas reales", () => {
    expect(isDay("2026-02-28")).toBe(true);
    for (const bad of ["2026-02-30", "Fatura", "28/02/2026", "0001-01-01"]) expect(isDay(bad)).toBe(false);
  });
  it("calcula hoy según la zona horaria", () => {
    const instant = new Date("2026-12-01T03:00:00Z");
    expect(today("Europe/Lisbon", instant)).toBe("2026-12-01");
    expect(today("America/Mexico_City", instant)).toBe("2026-11-30");
  });
  it("lista meses cruzando el año", () => expect(lastMonths("2026-01-31", 3)).toEqual(["2025-11", "2025-12", "2026-01"]));
});

describe("recurrencia", () => {
  const rule = (extra: Partial<Schedule>): Schedule => ({
    frequency: "MONTHLY", interval: 1, startDate: "2026-01-01", endDate: null, maxOccurrences: null, weekendAdjustment: "NONE", onlyInSeason: false, ...extra,
  });
  const dates = (...args: Parameters<typeof occurrencesBetween>) => occurrencesBetween(...args).map((o) => o.date);

  it("el día 31 no se salta ningún mes", () =>
    expect(dates(rule({ startDate: "2026-01-31" }), "2026-01-01", "2026-06-30")).toEqual(["2026-01-31", "2026-02-28", "2026-03-31", "2026-04-30", "2026-05-31", "2026-06-30"]));
  it("una regla diaria antigua sigue funcionando", () =>
    expect(dates(rule({ frequency: "DAILY", startDate: "2010-01-01" }), "2026-12-01", "2026-12-31")).toHaveLength(31));
  it("el ajuste de fin de semana cae en el mes correcto y una sola vez", () => {
    const r = rule({ startDate: "2026-02-01", weekendAdjustment: "PREVIOUS_FRIDAY" });
    expect(dates(r, "2026-01-01", "2026-01-31")).toEqual(["2026-01-30"]);
    expect(dates(r, "2026-02-01", "2026-02-28")).toEqual(["2026-02-27"]); // 1 de marzo, domingo
    expect(dates(rule({ startDate: "2026-01-31", weekendAdjustment: "NEXT_MONDAY" }), "2026-02-01", "2026-02-27")).toEqual(["2026-02-02"]);
  });
  it("ventanas consecutivas cubren todo sin repetir", () => {
    for (const frequency of ["DAILY", "WEEKLY", "MONTHLY", "YEARLY"] as const)
      for (const weekendAdjustment of ["NONE", "PREVIOUS_FRIDAY", "NEXT_MONDAY"] as const)
        for (const interval of [1, 2, 5]) {
          const r = rule({ frequency, interval, weekendAdjustment, startDate: "2024-01-31" });
          const whole = occurrencesBetween(r, "2024-01-01", "2027-12-31").map((o) => o.ruleDate);
          const byMonth = lastMonths("2027-12-01", 48).flatMap((m) => {
            const last = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5)), 0)).getUTCDate();
            return occurrencesBetween(r, `${m}-01`, `${m}-${last}`).map((o) => o.ruleDate);
          });
          expect(new Set(byMonth).size).toBe(byMonth.length);
          expect([...byMonth].sort()).toEqual(whole.filter((d) => byMonth.includes(d)));
          expect(byMonth.length).toBe(whole.length);
        }
  });
  it("respeta fin, número de repeticiones y temporadas", () => {
    expect(dates(rule({ endDate: "2026-02-15" }), "2026-01-01", "2026-12-31")).toEqual(["2026-01-01", "2026-02-01"]);
    expect(dates(rule({ maxOccurrences: 3 }), "2026-03-01", "2026-12-31")).toEqual(["2026-03-01"]);
    const season = [{ startDate: "2026-06-01", endDate: "2026-07-31" }];
    expect(dates(rule({ onlyInSeason: true }), "2026-01-01", "2026-12-31", season)).toEqual(["2026-06-01", "2026-07-01"]);
    expect(dates(rule({ onlyInSeason: true }), "2026-01-01", "2026-12-31")).toEqual([]);
  });
  it("próxima fecha y coste mensual", () => {
    expect(nextOccurrence(rule({ frequency: "YEARLY", startDate: "2024-02-29" }), "2026-03-01")?.date).toBe("2027-02-28");
    expect(monthlyEquivalent(12000, "YEARLY", 1)).toBe(1000);
    expect(monthlyEquivalent(900, "MONTHLY", 3)).toBe(300);
  });
});

describe("deudas", () => {
  it("proyecta cuotas e intereses", () => {
    expect(projectDebt(100000, 0, 25000)).toEqual({ months: 4, interestCents: 0 });
    expect(monthlyInterest(1000000, 600)).toBe(5000);
    expect(projectDebt(1000000, 600, 5000)).toBeNull();
    const loan = projectDebt(1000000, 600, 50000)!;
    expect(loan.months).toBe(22);
    expect(loan.interestCents).toBeGreaterThan(50000);
  });
});

describe("extractos CSV", () => {
  it("banco portugués con preámbulo, ; y débito/crédito", () => {
    const text = 'Titular;Persona de Prueba\nConta;PT50\n\nData Mov.;Data Valor;Descrição;Débito;Crédito;Saldo\n05-12-2026;05-12-2026;COMPRA CONTINENTE;45,30;;954,70\n06-12-2026;06-12-2026;"VENCIMENTO; DEZ";;1.500,00;2.454,70\nSaldo final;;;;;2.454,70\n';
    const { rows, skipped } = statementRows(readStatement(text)!);
    expect(rows).toEqual([
      { date: "2026-12-05", description: "COMPRA CONTINENTE", cents: -4530 },
      { date: "2026-12-06", description: "VENCIMENTO; DEZ", cents: 150000 },
    ]);
    expect(skipped).toHaveLength(1);
  });
  it("formato internacional con coma y fecha ISO", () => {
    const { rows } = statementRows(readStatement("Type,Completed Date,Description,Amount,Currency\nCARD,2026-12-01 10:00:00,Netflix,-12.99,EUR\n")!);
    expect(rows).toEqual([{ date: "2026-12-01", description: "Netflix", cents: -1299 }]);
  });
  it("detecta mes/día cuando es evidente", () =>
    expect(readStatement("Date,Description,Amount\n12/25/2026,x,-1\n01/02/2026,y,-1\n")!.dateOrder).toBe("MDY"));
  it("lee Windows-1252", () => expect(decodeText(new Uint8Array([0x44, 0xe9, 0x62]).buffer)).toBe("Déb"));
  it("al exportar neutraliza fórmulas y escapa separadores", () =>
    expect(toCsv(["a", "b"], [["=HYPERLINK(1)", 'x;"y"'], ["ok", -5]])).toBe('\ufeffa;b\r\n\'=HYPERLINK(1);"x;""y"""\r\nok;-5'));
});

describe("avisos", () => {
  const base: InsightInput = { currency: "EUR", categories: [], subscriptions: [], budgets: [], overdueInvoices: 0, incomeCents: 0, expenseCents: 0, negativeAccounts: [] };
  it("sin datos no inventa nada", () => expect(buildInsights(base)).toEqual([]));
  it("detecta duplicados, excesos y ahorro", () => {
    const titles = buildInsights({
      ...base,
      subscriptions: [{ name: "Netflix", monthlyCents: 1299 }, { name: "NETFLIX ", monthlyCents: 899 }, { name: "Spotify", monthlyCents: 999 }],
      categories: [{ name: "Comida", currentCents: 30000, averageCents: 20000 }, { name: "Ocio", currentCents: 1100, averageCents: 100 }],
      budgets: [{ category: "Comida", spentCents: 30000, limitCents: 25000 }, { category: "Ocio", spentCents: 850, limitCents: 1000 }],
      incomeCents: 100000, expenseCents: 60000,
    }).map((i) => i.title);
    expect(titles).toEqual(["Presupuesto superado: Comida", "Ocio: 85 % del presupuesto", "¿Suscripción duplicada? Netflix", "Más gasto en Comida", "Estás ahorrando un 40 %"]);
  });
});
