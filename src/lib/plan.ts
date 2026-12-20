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
}

export const FREE_PLAN: Plan = { state: "free", trialDaysLeft: 0, renewsOn: null, canceling: false, paymentFailed: false };

export function planOf(
  input: { createdAt: Date; trialDays: number; subscription: { status: string | null; currentPeriodEnd: Date | null; cancelAtPeriodEnd: boolean } | null },
  now = new Date(),
): Plan {
  const { subscription } = input;
  if (subscription && hasAccess(subscription.status)) {
    return { state: "active", trialDaysLeft: 0, renewsOn: subscription.currentPeriodEnd, canceling: subscription.cancelAtPeriodEnd, paymentFailed: subscription.status === "past_due" };
  }
  const left = Math.ceil((input.createdAt.getTime() + input.trialDays * DAY - now.getTime()) / DAY);
  return { ...FREE_PLAN, state: left > 0 ? "trial" : "ended", trialDaysLeft: Math.max(0, left) };
}

/** "4,99 € al mes" */
export function formatPrice(price: { unit_amount: number | null; currency: string; recurring: { interval: string; interval_count: number } | null }): string | null {
  if (price.unit_amount === null || !price.recurring) return null;
  const { interval, interval_count: count } = price.recurring;
  const names: Record<string, [string, string]> = { day: ["al día", "días"], week: ["a la semana", "semanas"], month: ["al mes", "meses"], year: ["al año", "años"] };
  const period = names[interval];
  if (!period) return null;
  const amount = new Intl.NumberFormat("es-ES", { style: "currency", currency: price.currency.toUpperCase() }).format(price.unit_amount / 100);
  return `${amount} ${count === 1 ? period[0] : `cada ${count} ${period[1]}`}`;
}
