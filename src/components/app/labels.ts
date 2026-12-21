import type { AccountType, DebtKind, Frequency, WeekendAdjustment } from "@/db/schema";

export const ACCOUNT_TYPES: Record<AccountType, string> = { BANK: "Banco", CASH: "Efectivo", SAVINGS: "Ahorro", CREDIT_CARD: "Tarjeta de crédito", INVESTMENT: "Inversión" };
export const DEBT_KINDS: Record<DebtKind, string> = { LOAN: "Préstamo", FINANCING: "Financiación de una compra", CARD: "Tarjeta", PERSONAL: "Deuda con una persona" };
export const FREQUENCIES: Record<Frequency, string> = { DAILY: "Cada día", WEEKLY: "Cada semana", MONTHLY: "Cada mes", YEARLY: "Cada año" };
export const WEEKENDS: Record<WeekendAdjustment, string> = { NONE: "Dejarlo en su fecha", PREVIOUS_FRIDAY: "Adelantarlo al viernes", NEXT_MONDAY: "Pasarlo al lunes" };
export const SCOPES = { PERSONAL: "Personal", BUSINESS: "Negocio" } as const;

const UNITS: Record<Frequency, string> = { DAILY: "días", WEEKLY: "semanas", MONTHLY: "meses", YEARLY: "años" };
export const frequencyText = (frequency: Frequency, interval: number) => (interval === 1 ? FREQUENCIES[frequency] : `Cada ${interval} ${UNITS[frequency]}`);
