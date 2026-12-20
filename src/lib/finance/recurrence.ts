import type { Frequency, WeekendAdjustment } from "@/db/schema";
import { addDays, addMonths, daysBetween, weekday, type Day } from "./dates";

export interface Schedule {
  frequency: Frequency;
  interval: number;
  startDate: Day;
  endDate: Day | null;
  maxOccurrences: number | null;
  weekendAdjustment: WeekendAdjustment;
  onlyInSeason: boolean;
}

export interface Occurrence {
  /** Fecha teórica según la regla: identifica la repetición. */
  ruleDate: Day;
  /** Fecha en la que se cobra, ya ajustada si cae en fin de semana. */
  date: Day;
}

/** La repetición n se calcula siempre desde el inicio: así el día 31 no se "pierde" al pasar por febrero. */
function nth(schedule: Schedule, n: number): Day {
  const step = n * schedule.interval;
  switch (schedule.frequency) {
    case "DAILY":
      return addDays(schedule.startDate, step);
    case "WEEKLY":
      return addDays(schedule.startDate, step * 7);
    case "MONTHLY":
      return addMonths(schedule.startDate, step);
    case "YEARLY":
      return addMonths(schedule.startDate, step * 12);
  }
}

export function adjustWeekend(day: Day, adjustment: WeekendAdjustment): Day {
  const current = weekday(day);
  if (adjustment === "NONE" || (current !== 0 && current !== 6)) return day;
  if (adjustment === "PREVIOUS_FRIDAY") return addDays(day, current === 6 ? -1 : -2);
  return addDays(day, current === 6 ? 2 : 1);
}

/** Repeticiones cuya fecha de cobro está entre `from` y `to`, ambos incluidos. */
export function occurrencesBetween(
  schedule: Schedule,
  from: Day,
  to: Day,
  seasons: { startDate: Day; endDate: Day }[] = [],
): Occurrence[] {
  if (to < from) return [];
  // Salta directamente cerca de `from`; una regla antigua no recorre todo su pasado.
  const longestPeriod = { DAILY: 1, WEEKLY: 7, MONTHLY: 31, YEARLY: 366 }[schedule.frequency] * schedule.interval;
  let n = Math.max(0, Math.floor((daysBetween(schedule.startDate, from) - 3) / longestPeriod));
  const result: Occurrence[] = [];

  for (; schedule.maxOccurrences === null || n < schedule.maxOccurrences; n++) {
    const ruleDate = nth(schedule, n);
    if (schedule.endDate && ruleDate > schedule.endDate) break;
    if (ruleDate > addDays(to, 2)) break; // como mucho se adelanta 2 días por fin de semana
    const date = adjustWeekend(ruleDate, schedule.weekendAdjustment);
    if (date < from || date > to) continue;
    if (schedule.onlyInSeason && !seasons.some((s) => ruleDate >= s.startDate && ruleDate <= s.endDate)) continue;
    result.push({ ruleDate, date });
  }
  return result;
}

export function nextOccurrence(schedule: Schedule, after: Day, seasons: { startDate: Day; endDate: Day }[] = []): Occurrence | null {
  const horizon = Math.max(366, 366 * (schedule.frequency === "YEARLY" ? schedule.interval : 1), schedule.interval * 31) + 7;
  return occurrencesBetween(schedule, addDays(after, 1), addDays(after, horizon), seasons)[0] ?? null;
}

/** Coste medio mensual, para comparar un seguro anual con una suscripción mensual. */
export function monthlyEquivalent(cents: number, frequency: Frequency, interval: number): number {
  const perYear = { DAILY: 365.25, WEEKLY: 365.25 / 7, MONTHLY: 12, YEARLY: 1 }[frequency] / interval;
  return Math.round((cents * perYear) / 12);
}
