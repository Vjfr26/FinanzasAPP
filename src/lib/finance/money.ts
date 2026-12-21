import type { Currency } from "@/db/schema";

export const CURRENCIES: Record<Currency, string> = {
  EUR: "Euro (€)",
  USD: "Dólar estadounidense ($)",
  GBP: "Libra esterlina (£)",
  MXN: "Peso mexicano (MXN)",
  BRL: "Real brasileño (R$)",
  CHF: "Franco suizo (CHF)",
};

/** 100.000 millones: muy por encima de cualquier uso real y dentro del rango exacto de JavaScript. */
export const MAX_CENTS = 10_000_000_000_000;

/**
 * Convierte lo que escribe una persona (o exporta un banco) en céntimos exactos.
 * Acepta "1.234,56", "1,234.56", "45.30", "45,3", "-12 €" y "(12,00)".
 * Devuelve null si no es un importe: nunca inventa un 0.
 */
export function parseMoney(input: string): number | null {
  let text = input.replace(/[\s\u00a0\u202f'’]/g, "").replace(/EUR|USD|GBP|MXN|BRL|CHF|R\$|[€$£]/gi, "");
  let negative = false;
  if (/^\(.+\)$/.test(text)) {
    negative = true;
    text = text.slice(1, -1);
  }
  const sign = /^([+-])|([+-])$/.exec(text);
  if (sign) {
    negative ||= sign[0] === "-";
    text = text.replace(/^[+-]|[+-]$/, "");
  }
  if (!/^\d[\d.,]*$/.test(text)) return null;

  const lastSeparator = Math.max(text.lastIndexOf(","), text.lastIndexOf("."));
  let whole = text;
  let decimals = "";
  if (lastSeparator >= 0) {
    const separator = text[lastSeparator];
    const tail = text.slice(lastSeparator + 1);
    const mixed = text.includes(",") && text.includes(".");
    const repeated = text.indexOf(separator) !== lastSeparator;
    // Un importe no tiene 3 decimales: "1.234" son mil doscientos treinta y cuatro.
    if (!(repeated || (!mixed && tail.length === 3))) {
      if (tail.length > 2) return null;
      whole = text.slice(0, lastSeparator);
      decimals = tail;
    }
  }
  const groups = whole.split(/[.,]/);
  if (groups.length > 1 && (groups[0].length > 3 || groups.slice(1).some((group) => group.length !== 3))) return null;

  const cents = Number(groups.join("")) * 100 + Number(decimals.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents) || cents > MAX_CENTS) return null;
  return negative && cents !== 0 ? -cents : cents;
}

export function formatMoney(cents: number, currency: Currency, options: { sign?: boolean; round?: boolean } = {}): string {
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency,
    useGrouping: "always",
    signDisplay: options.sign ? "exceptZero" : "auto",
    ...(options.round ? { maximumFractionDigits: 0 } : {}),
  }).format(cents / 100);
}

/** Valor para rellenar un campo de formulario: 123456 → "1234,56". */
export function centsToInput(cents: number): string {
  const absolute = Math.abs(cents);
  return `${cents < 0 ? "-" : ""}${Math.floor(absolute / 100)},${String(absolute % 100).padStart(2, "0")}`;
}

/** Unidades de cada moneda por 1 EUR. EUR siempre vale 1. */
export type Rates = Partial<Record<Currency, number>>;

export function convert(cents: number, from: Currency, to: Currency, rates: Rates): number | null {
  if (from === to) return cents;
  const fromRate = from === "EUR" ? 1 : rates[from];
  const toRate = to === "EUR" ? 1 : rates[to];
  if (!fromRate || !toRate) return null;
  return Math.round((cents / fromRate) * toRate);
}

/** Suma importes de varias monedas. Lo que no se puede convertir se informa, no se suma en silencio. */
export function sumIn(
  to: Currency,
  amounts: Iterable<{ cents: number; currency: Currency }>,
  rates: Rates,
): { cents: number; missing: Currency[] } {
  let cents = 0;
  const missing = new Set<Currency>();
  for (const amount of amounts) {
    const converted = convert(amount.cents, amount.currency, to, rates);
    if (converted !== null) cents += converted;
    else if (amount.cents !== 0) missing.add(amount.currency);
  }
  return { cents, missing: [...missing] };
}
