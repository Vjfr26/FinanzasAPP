import { describe, expect, it } from "vitest";
import { formatPrice, planOf, withdrawalDeadline } from "@/lib/plan";

const now = new Date("2026-12-20T12:00:00Z");
const ago = (days: number) => new Date(now.getTime() - days * 86_400_000);
const subscription = (status: string | null) => ({ status, currentPeriodEnd: new Date("2027-01-20T00:00:00Z"), cancelAtPeriodEnd: false, startedAt: ago(40) });

describe("estado de la suscripción", () => {
  it("la prueba dura los días configurados y después queda en solo lectura", () => {
    expect(planOf({ createdAt: now, trialDays: 30, subscription: null }, now)).toMatchObject({ state: "trial", trialDaysLeft: 30 });
    expect(planOf({ createdAt: ago(29.5), trialDays: 30, subscription: null }, now)).toMatchObject({ state: "trial", trialDaysLeft: 1 });
    expect(planOf({ createdAt: ago(30), trialDays: 30, subscription: null }, now).state).toBe("ended");
    expect(planOf({ createdAt: now, trialDays: 0, subscription: null }, now).state).toBe("ended");
  });
  it("un cobro fallido avisa pero no corta; una cancelada sí, aunque quede un cliente en Stripe", () => {
    const old = { createdAt: ago(100), trialDays: 30 };
    expect(planOf({ ...old, subscription: subscription("active") }, now)).toMatchObject({ state: "active", paymentFailed: false });
    expect(planOf({ ...old, subscription: subscription("past_due") }, now)).toMatchObject({ state: "active", paymentFailed: true });
    for (const status of ["canceled", "unpaid", "incomplete", "incomplete_expired", "paused", null]) {
      expect(planOf({ ...old, subscription: subscription(status) }, now).state, String(status)).toBe("ended");
    }
  });
  it("abandonar el pago durante la prueba no la pierde", () => {
    expect(planOf({ createdAt: ago(5), trialDays: 30, subscription: subscription("incomplete") }, now).state).toBe("trial");
  });
});

it("se puede desistir 14 días completos, sin contar el de la contratación", () => {
  expect(withdrawalDeadline(now, now)).toEqual(new Date("2027-01-03T12:00:00Z"));
  expect(withdrawalDeadline(ago(14.9), now)).not.toBeNull();
  expect(withdrawalDeadline(ago(15), now)).toBeNull();
  expect(withdrawalDeadline(null, now)).toBeNull();
  const plan = (startedAt: Date, status = "active") => planOf({ createdAt: ago(100), trialDays: 30, subscription: { ...subscription(status), startedAt } }, now);
  expect(plan(ago(3)).withdrawUntil).toEqual(new Date(ago(3).getTime() + 14 * 86_400_000));
  expect(plan(ago(40)).withdrawUntil).toBeNull();
  expect(plan(ago(3), "canceled").withdrawUntil).toBeNull();
});

it("precio legible", () => {
  const recurring = (interval: string, interval_count = 1) => ({ interval, interval_count });
  expect(formatPrice({ unit_amount: 499, currency: "eur", recurring: recurring("month") })).toBe("4,99\u00a0€ al mes");
  expect(formatPrice({ unit_amount: 4900, currency: "eur", recurring: recurring("year") })).toBe("49,00\u00a0€ al año");
  expect(formatPrice({ unit_amount: 1200, currency: "eur", recurring: recurring("month", 3) })).toBe("12,00\u00a0€ cada 3 meses");
  expect(formatPrice({ unit_amount: 499, currency: "eur", recurring: recurring("month") }, "pt")).toBe("4,99\u00a0€ por mês");
  expect(formatPrice({ unit_amount: null, currency: "eur", recurring: recurring("month") })).toBeNull();
  expect(formatPrice({ unit_amount: 499, currency: "eur", recurring: null })).toBeNull();
});
