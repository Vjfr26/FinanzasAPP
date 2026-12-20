import "server-only";
import { sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { currencyEnum, fxRates, type Currency } from "@/db/schema";
import type { Rates } from "@/lib/finance/money";

const SOURCE = "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml";
const REFRESH_MS = 12 * 60 * 60 * 1000;
const RETRY_MS = 10 * 60 * 1000;
let lastAttempt = 0;

/** Lee el XML diario del Banco Central Europeo. Exportada para probarla. */
export function parseEcb(xml: string): { date: string; rates: Rates } | null {
  const date = /time=['"](\d{4}-\d{2}-\d{2})['"]/.exec(xml)?.[1];
  const rates: Rates = {};
  for (const [, code, rate] of xml.matchAll(/currency=['"]([A-Z]{3})['"]\s+rate=['"]([\d.]+)['"]/g)) {
    if ((currencyEnum.enumValues as string[]).includes(code) && Number(rate) > 0) rates[code as Currency] = Number(rate);
  }
  return date && Object.keys(rates).length > 0 ? { date, rates } : null;
}

async function refresh() {
  const response = await fetch(SOURCE, { signal: AbortSignal.timeout(5_000), cache: "no-store" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const parsed = parseEcb(await response.text());
  if (!parsed) throw new Error("formato inesperado");
  const rows = Object.entries(parsed.rates).map(([currency, perEur]) => ({ currency: currency as Currency, perEur, date: parsed.date, fetchedAt: new Date() }));
  await db()
    .insert(fxRates)
    .values(rows)
    .onConflictDoUpdate({ target: fxRates.currency, set: { perEur: sql`excluded.per_eur`, date: sql`excluded.date`, fetchedAt: sql`excluded.fetched_at` } });
}

/** Tipos de cambio guardados; se renuevan dos veces al día. Si el BCE falla, se usan los últimos conocidos. */
export const getRates = cache(async (): Promise<{ rates: Rates; date: string | null }> => {
  const read = () => db().select().from(fxRates);
  let rows = await read();
  const stale = rows.length === 0 || Date.now() - Math.min(...rows.map((r) => r.fetchedAt.getTime())) > REFRESH_MS;
  if (stale && Date.now() - lastAttempt > RETRY_MS) {
    lastAttempt = Date.now();
    try {
      await refresh();
      rows = await read();
    } catch (error) {
      console.warn("No se han podido actualizar los tipos de cambio:", error instanceof Error ? error.message : error);
    }
  }
  return { rates: Object.fromEntries(rows.map((r) => [r.currency, r.perEur])), date: rows[0]?.date ?? null };
});
