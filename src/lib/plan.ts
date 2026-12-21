const DAY = 86_400_000;
/** Estados de Stripe con acceso. "past_due": el cobro ha fallado y Stripe lo reintenta; no se corta el servicio todavía. */
const WITH_ACCESS = new Set(["active", "trialing", "past_due"]);
export const hasAccess = (status: string | null | undefined) => WITH_ACCESS.has(status ?? "");

export interface Plan {
  /** free: sin cobro. trial: prueba. active: suscripción al día. ended: solo lectura. */
  state: "free" | "trial" | "active" | "ended";
  trialDaysLeft: number;
  renewsOn: Date | null;
  canceling: boolean;
  paymentFailed: boolean;
  /** Último día para desistir con reembolso, o null si ya ha pasado. */
  withdrawUntil: Date | null;
}

const WITHDRAWAL = 14 * DAY;
/** El día de la contratación no cuenta. Se da un día de más para que ninguna zona horaria acorte el plazo legal. */
export const withdrawalDeadline = (startedAt: Date | null, now = new Date()) =>
  startedAt && now.getTime() < startedAt.getTime() + WITHDRAWAL + DAY ? new Date(startedAt.getTime() + WITHDRAWAL) : null;

export const FREE_PLAN: Plan = { state: "free", trialDaysLeft: 0, renewsOn: null, canceling: false, paymentFailed: false, withdrawUntil: null };

export function planOf(
  input: { createdAt: Date; trialDays: number; subscription: { status: string | null; currentPeriodEnd: Date | null; cancelAtPeriodEnd: boolean; startedAt: Date | null } | null },
  now = new Date(),
): Plan {
  const { subscription } = input;
  if (subscription && hasAccess(subscription.status)) {
    return { state: "active", trialDaysLeft: 0, renewsOn: subscription.currentPeriodEnd, canceling: subscription.cancelAtPeriodEnd, paymentFailed: subscription.status === "past_due", withdrawUntil: withdrawalDeadline(subscription.startedAt, now) };
  }
  const left = Math.ceil((input.createdAt.getTime() + input.trialDays * DAY - now.getTime()) / DAY);
  return { ...FREE_PLAN, state: left > 0 ? "trial" : "ended", trialDaysLeft: Math.max(0, left) };
}

export type Language = "es" | "pt";
const PERIODS: Record<Language, { locale: string; every: string; names: Record<string, [one: string, many: string]> }> = {
  es: { locale: "es-ES", every: "cada", names: { day: ["al día", "días"], week: ["a la semana", "semanas"], month: ["al mes", "meses"], year: ["al año", "años"] } },
  pt: { locale: "pt-PT", every: "a cada", names: { day: ["por dia", "dias"], week: ["por semana", "semanas"], month: ["por mês", "meses"], year: ["por ano", "anos"] } },
};
export interface RecurringPrice {
  unit_amount: number | null;
  currency: string;
  recurring: { interval: string; interval_count: number } | null;
}

/** "4,99 € al mes" */
export function formatPrice(price: RecurringPrice, language: Language = "es"): string | null {
  if (price.unit_amount === null || !price.recurring) return null;
  const { locale, every, names } = PERIODS[language];
  const { interval, interval_count: count } = price.recurring;
  const period = names[interval];
  if (!period) return null;
  const amount = new Intl.NumberFormat(locale, { style: "currency", currency: price.currency.toUpperCase() }).format(price.unit_amount / 100);
  return `${amount} ${count === 1 ? period[0] : `${every} ${count} ${period[1]}`}`;
}
