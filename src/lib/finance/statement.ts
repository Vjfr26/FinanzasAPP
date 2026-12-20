import Papa from "papaparse";
import { makeDay, type Day } from "./dates";
import { parseMoney } from "./money";

/** Lectura de extractos bancarios en CSV, con cabeceras en español, portugués o inglés. */

export type Field = "date" | "description" | "amount" | "debit" | "credit";
export type Mapping = Partial<Record<Field, number>>;
export type DateOrder = "DMY" | "MDY";
export interface Statement {
  headers: string[];
  rows: string[][];
  mapping: Mapping;
  dateOrder: DateOrder;
}
export interface StatementRow {
  date: Day;
  description: string;
  /** Positivo = ingreso, negativo = gasto. */
  cents: number;
}

const normalize = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

// El orden importa: se prefiere la primera coincidencia.
const KNOWN: Record<Field, RegExp[]> = {
  date: [/^(data|fecha|date)( (de )?(mov\w*|operacion|operacao|lancamento|contable))?$/, /^(completed|started|booking|transaction) date$/, /^data\b|^fecha\b|\bdate\b/],
  description: [/^(descricao|descripcion|concepto|description|movimento|movimiento|detalhe|detalle|payee)$/, /descri|concept|payee|benefici|referenc/],
  debit: [/^(debito|debitos|cargo|cargos|debit|saida|money out|paid out)\b/],
  credit: [/^(credito|creditos|abono|abonos|credit|entrada|money in|paid in)\b/],
  amount: [/^(importe|montante|valor|monto|amount|quantia)$/, /^(importe|montante|monto|amount)\b/],
};

function guessMapping(headers: string[]): Mapping {
  const names = headers.map(normalize);
  const mapping: Mapping = {};
  for (const field of Object.keys(KNOWN) as Field[]) {
    for (const pattern of KNOWN[field]) {
      const index = names.findIndex((name, i) => pattern.test(name) && !Object.values(mapping).includes(i));
      if (index >= 0) {
        mapping[field] = index;
        break;
      }
    }
  }
  if (mapping.amount !== undefined) {
    delete mapping.debit;
    delete mapping.credit;
  }
  return mapping;
}

const isUsable = (m: Mapping) =>
  m.date !== undefined && m.description !== undefined && (m.amount !== undefined || m.debit !== undefined || m.credit !== undefined);

export function parseDate(text: string, order: DateOrder): Day | null {
  const iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/.exec(text.trim());
  if (iso) return makeDay(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const local = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?!\d)/.exec(text.trim());
  if (!local) return null;
  const [first, second] = [Number(local[1]), Number(local[2])];
  const year = local[3].length === 2 ? 2000 + Number(local[3]) : Number(local[3]);
  return order === "DMY" ? makeDay(year, second, first) : makeDay(year, first, second);
}

export function readStatement(text: string): Statement | null {
  const table = Papa.parse<string[]>(text.replace(/^\ufeff/, ""), { skipEmptyLines: "greedy", delimitersToGuess: [";", ",", "\t", "|"] }).data;
  if (table.length < 2) return null;
  // Muchos bancos ponen el titular y el IBAN antes de la tabla: se busca la fila de cabeceras.
  let headerRow = table.slice(0, 30).findIndex((row) => isUsable(guessMapping(row)));
  if (headerRow < 0) headerRow = 0;
  const headers = table[headerRow].map((cell) => cell.trim());
  const rows = table.slice(headerRow + 1).filter((row) => row.length > 1);
  const mapping = guessMapping(headers);
  // 12/25/2026 solo puede ser mes/día; si no hay pruebas, se usa el orden europeo.
  const samples = mapping.date === undefined ? [] : rows.map((row) => row[mapping.date!] ?? "");
  const monthFirst = samples.some((s) => /^\d{1,2}[-/.](1[3-9]|2\d|3[01])[-/.]/.test(s.trim()));
  const dayFirst = samples.some((s) => /^(1[3-9]|2\d|3[01])[-/.]\d{1,2}[-/.]/.test(s.trim()));
  return { headers, rows, mapping, dateOrder: monthFirst && !dayFirst ? "MDY" : "DMY" };
}

export function statementRows(statement: Statement): { rows: StatementRow[]; skipped: { line: string; reason: string }[] } {
  const { mapping, dateOrder } = statement;
  const rows: StatementRow[] = [];
  const skipped: { line: string; reason: string }[] = [];
  for (const row of statement.rows) {
    const cell = (field: Field) => (mapping[field] === undefined ? "" : (row[mapping[field]!] ?? "").trim());
    const skip = (reason: string) => skipped.push({ line: row.join(" · ").slice(0, 160), reason });
    const date = parseDate(cell("date"), dateOrder);
    if (!date) {
      skip("fecha no reconocida");
      continue;
    }
    let cents: number | null;
    if (mapping.amount !== undefined) {
      cents = parseMoney(cell("amount"));
    } else {
      const debit = cell("debit") ? parseMoney(cell("debit")) : 0;
      const credit = cell("credit") ? parseMoney(cell("credit")) : 0;
      cents = debit === null || credit === null ? null : Math.abs(credit) - Math.abs(debit);
    }
    if (cents === null) skip("importe no reconocido");
    else if (cents === 0) skip("importe cero");
    else rows.push({ date, description: cell("description").replace(/\s+/g, " ").slice(0, 200) || "Sin descripción", cents });
  }
  return { rows, skipped };
}

/** Los bancos antiguos exportan en Windows-1252; si no es UTF-8 válido, se lee así. */
export function decodeText(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

/** Evita que Excel ejecute una celda como fórmula y escapa comas, comillas y saltos de línea. */
export function toCsv(headers: string[], rows: (string | number)[][]): string {
  const cell = (value: string | number) => {
    const risky = typeof value === "string" && /^[=+\-@\t\r]/.test(value) && !/^-\d+(,\d+)?$/.test(value);
    const text = risky ? `'${value}` : String(value);
    return /[";\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return "\ufeff" + [headers, ...rows].map((row) => row.map(cell).join(";")).join("\r\n");
}
