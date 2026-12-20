import type { Currency } from "@/db/schema";
import { formatMoney } from "./money";

export interface Insight {
  tone: "good" | "info" | "warning" | "danger";
  title: string;
  detail: string;
  href: string;
}

export interface InsightInput {
  currency: Currency;
  /** Gasto por categoría: mes en curso y media mensual de los 3 meses anteriores. */
  categories: { name: string; currentCents: number; averageCents: number }[];
  subscriptions: { name: string; monthlyCents: number }[];
  budgets: { category: string; spentCents: number; limitCents: number }[];
  overdueInvoices: number;
  incomeCents: number;
  expenseCents: number;
  negativeAccounts: string[];
}

const simplify = (name: string) =>
  name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

/** Avisos calculados con los datos reales de la persona. Si no hay nada que decir, devuelve una lista vacía. */
export function buildInsights(input: InsightInput): Insight[] {
  const money = (cents: number) => formatMoney(cents, input.currency);
  const insights: Insight[] = [];

  if (input.overdueInvoices > 0) {
    insights.push({
      tone: "danger",
      title: input.overdueInvoices === 1 ? "1 factura vencida" : `${input.overdueInvoices} facturas vencidas`,
      detail: "Págala o márcala como pagada para evitar recargos.",
      href: "/facturas",
    });
  }
  for (const account of input.negativeAccounts) {
    insights.push({ tone: "danger", title: `${account} está en negativo`, detail: "Revisa el saldo para evitar comisiones por descubierto.", href: "/accounts" });
  }
  for (const budget of input.budgets) {
    const used = budget.spentCents / budget.limitCents;
    if (used > 1) {
      insights.push({ tone: "danger", title: `Presupuesto superado: ${budget.category}`, detail: `Llevas ${money(budget.spentCents)} de ${money(budget.limitCents)}.`, href: "/budgets" });
    } else if (used >= 0.8) {
      insights.push({ tone: "warning", title: `${budget.category}: ${Math.round(used * 100)} % del presupuesto`, detail: `Te quedan ${money(budget.limitCents - budget.spentCents)}.`, href: "/budgets" });
    }
  }
  const groups = Map.groupBy(input.subscriptions, (item) => simplify(item.name));
  for (const [key, items] of groups) {
    if (key && items.length > 1) {
      const extra = items.slice(1).reduce((sum, item) => sum + item.monthlyCents, 0);
      insights.push({ tone: "warning", title: `¿Suscripción duplicada? ${items[0].name}`, detail: `Aparece ${items.length} veces. Ahorrarías unos ${money(extra)} al mes.`, href: "/servicios" });
    }
  }
  for (const category of input.categories) {
    const extra = category.currentCents - category.averageCents;
    if (category.averageCents > 0 && extra >= 2_000 && extra / category.averageCents >= 0.2) {
      insights.push({ tone: "warning", title: `Más gasto en ${category.name}`, detail: `${money(extra)} por encima de tu media de los últimos 3 meses.`, href: "/reports" });
    }
  }
  if (input.incomeCents > 0) {
    const rate = Math.round(((input.incomeCents - input.expenseCents) / input.incomeCents) * 100);
    if (rate >= 10) insights.push({ tone: "good", title: `Estás ahorrando un ${rate} %`, detail: "De lo que has ingresado este mes.", href: "/reports" });
    else if (rate < 0) insights.push({ tone: "warning", title: "Gastas más de lo que ingresas", detail: `Este mes vas ${money(input.expenseCents - input.incomeCents)} por encima.`, href: "/reports" });
  }
  return insights;
}
