/** Fechas contables como texto AAAA-MM-DD: se comparan como texto y no dependen de la zona horaria. */
export type Day = string;

const pad = (value: number, size = 2) => String(value).padStart(size, "0");
const toDay = (date: Date): Day => `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
const toDate = (day: Day) => new Date(`${day}T00:00:00Z`);

export function makeDay(year: number, month: number, dayOfMonth: number): Day | null {
  const date = new Date(Date.UTC(year, month - 1, dayOfMonth));
  const valid = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === dayOfMonth;
  return valid && year >= 1900 && year <= 2200 ? toDay(date) : null;
}

export function isDay(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return !!match && makeDay(Number(match[1]), Number(match[2]), Number(match[3])) !== null;
}

export function today(timeZone: string, now = new Date()): Day {
  return new Intl.DateTimeFormat("sv-SE", { timeZone, dateStyle: "short" }).format(now);
}

export function addDays(day: Day, amount: number): Day {
  const date = toDate(day);
  date.setUTCDate(date.getUTCDate() + amount);
  return toDay(date);
}

/** Suma meses sin desbordar: 31 de enero + 1 mes = 28 (o 29) de febrero. */
export function addMonths(day: Day, amount: number): Day {
  const [year, month, dayOfMonth] = day.split("-").map(Number);
  const index = year * 12 + (month - 1) + amount;
  const targetYear = Math.floor(index / 12);
  const targetMonth = (index % 12) + 1;
  const lastDay = new Date(Date.UTC(targetYear, targetMonth, 0)).getUTCDate();
  return `${pad(targetYear, 4)}-${pad(targetMonth)}-${pad(Math.min(dayOfMonth, lastDay))}`;
}

export const daysBetween = (from: Day, to: Day) => Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000);
/** 0 = domingo … 6 = sábado */
export const weekday = (day: Day) => toDate(day).getUTCDay();
export const monthOf = (day: Day) => day.slice(0, 7);
export const startOfMonth = (day: Day): Day => `${monthOf(day)}-01`;
export const endOfMonth = (day: Day): Day => addDays(addMonths(startOfMonth(day), 1), -1);
export const startOfYear = (day: Day): Day => `${day.slice(0, 4)}-01-01`;

/** Los `count` meses (AAAA-MM) que terminan en el mes de `day`, del más antiguo al más reciente. */
export function lastMonths(day: Day, count: number): string[] {
  return Array.from({ length: count }, (_, i) => monthOf(addMonths(startOfMonth(day), i - count + 1)));
}

export function formatDay(day: Day, style: "short" | "long" | "month" | "monthShort" = "short"): string {
  const date = toDate(day.length === 7 ? `${day}-01` : day);
  const formats: Record<typeof style, Intl.DateTimeFormatOptions> = {
    short: { day: "2-digit", month: "2-digit", year: "numeric" },
    long: { day: "numeric", month: "long", year: "numeric" },
    month: { month: "long", year: "numeric" },
    monthShort: { month: "short" },
  };
  return new Intl.DateTimeFormat("es-ES", { ...formats[style], timeZone: "UTC" }).format(date);
}

export function relativeDay(day: Day, from: Day): string {
  const days = daysBetween(from, day);
  if (days === 0) return "Hoy";
  if (days === 1) return "Mañana";
  if (days === -1) return "Ayer";
  return days > 0 ? `En ${days} días` : `Hace ${-days} días`;
}
