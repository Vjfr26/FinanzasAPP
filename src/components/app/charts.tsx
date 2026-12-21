"use client";

import { useState } from "react";
import type { Currency } from "@/db/schema";
import { formatDay } from "@/lib/finance/dates";
import { formatMoney } from "@/lib/finance/money";

interface Point {
  month: string;
  incomeCents: number;
  expenseCents: number;
  balanceCents: number;
}

/** Escala con divisiones redondas que incluye siempre el cero. */
function scale(values: number[]) {
  const max = Math.max(0, ...values);
  const min = Math.min(0, ...values);
  const rough = (max - min || 10_000) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough)!;
  const bottom = Math.floor(min / step) * step;
  const top = Math.max(bottom + step, Math.ceil(max / step) * step);
  const ticks = Array.from({ length: Math.round((top - bottom) / step) + 1 }, (_, i) => bottom + i * step);
  return { ticks, percent: (value: number) => ((value - bottom) / (top - bottom)) * 100 };
}

const compact = (cents: number, currency: Currency) =>
  new Intl.NumberFormat("es-ES", { style: "currency", currency, useGrouping: "always", notation: Math.abs(cents) >= 1_000_000 ? "compact" : "standard", maximumFractionDigits: Math.abs(cents) >= 1_000_000 ? 1 : 0 }).format(cents / 100);

function Frame({ ticks, percent, currency, children }: ReturnType<typeof scale> & { currency: Currency; children: React.ReactNode }) {
  return (
    <div className="relative h-56 pl-16">
      {ticks.map((tick) => (
        <div key={tick} aria-hidden className={`absolute left-16 right-0 border-t ${tick === 0 ? "border-input" : "border-border"}`} style={{ bottom: `${percent(tick)}%` }}>
          <span className="absolute right-full -translate-y-1/2 whitespace-nowrap pr-2 text-xs text-muted-foreground tabular">{compact(tick, currency)}</span>
        </div>
      ))}
      <div className="absolute inset-y-0 left-16 right-0">{children}</div>
    </div>
  );
}

function MonthLabels({ points }: { points: Point[] }) {
  const long = points.length > 12;
  const wide = long ? 4 : 1;
  const narrow = long ? 8 : points.length > 6 ? 3 : 1;
  return (
    <div aria-hidden className="mt-2 flex pl-16 text-xs text-muted-foreground">
      {points.map((p, i) => 
        <span key={p.month} className="flex min-w-0 flex-1 justify-center whitespace-nowrap">
          {i % wide === 0 && <span className={i % narrow === 0 ? "" : "hidden sm:inline"}>{formatDay(p.month, "monthShort").slice(0, 3)}{long && ` ${p.month.slice(2, 4)}`}</span>}
        </span>
      )}
    </div>
  );
}

function Tooltip({ index, count, title, rows }: { index: number; count: number; title: string; rows: { label: string; value: string; color?: string }[] }) {
  const center = ((index + 0.5) / count) * 100;
  return (
    <div role="status" className="pointer-events-none absolute top-0 z-10 min-w-44 rounded-lg border bg-card p-3 text-sm shadow-lg"
      style={center > 50 ? { right: `${100 - center + 4}%` } : { left: `${center + 4}%` }}>
      <p className="mb-1.5 text-xs text-muted-foreground first-letter:uppercase">{title}</p>
      {rows.map((row) => (
        <p key={row.label} className="flex items-center gap-2">
          {row.color && <span className="h-0.5 w-3 rounded" style={{ background: row.color }} />}
          <strong className="tabular">{row.value}</strong>
          <span className="text-muted-foreground">{row.label}</span>
        </p>
      ))}
    </div>
  );
}

function DataTable({ points, currency, columns }: { points: Point[]; currency: Currency; columns: [string, (p: Point) => number][] }) {
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Ver los datos en una tabla</summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full">
          <thead><tr className="border-b text-left text-muted-foreground"><th className="py-1.5 pr-4 font-medium">Mes</th>{columns.map(([name]) => <th key={name} className="px-2 text-right font-medium">{name}</th>)}</tr></thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.month} className="border-b last:border-0"><td className="py-1.5 pr-4 first-letter:uppercase">{formatDay(p.month, "month")}</td>{columns.map(([name, get]) => <td key={name} className="px-2 text-right tabular">{formatMoney(get(p), currency)}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export function FlowChart({ points, currency }: { points: Point[]; currency: Currency }) {
  const [active, setActive] = useState<number | null>(null);
  const axis = scale(points.flatMap((p) => [p.incomeCents, p.expenseCents]));
  return (
    <figure>
      <figcaption className="mb-4 flex gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-2"><span className="size-3 rounded-sm bg-chart-income" />Ingresos</span>
        <span className="flex items-center gap-2"><span className="size-3 rounded-sm bg-chart-expense" />Gastos</span>
      </figcaption>
      <Frame {...axis} currency={currency}>
        <div className="flex h-full" onPointerLeave={() => setActive(null)}>
          {points.map((p, i) => (
            <div key={p.month} tabIndex={0} role="img" onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}
              aria-label={`${formatDay(p.month, "month")}: ingresos ${formatMoney(p.incomeCents, currency)}, gastos ${formatMoney(p.expenseCents, currency)}`}
              className={`flex h-full min-w-0 flex-1 justify-center rounded-t-md ${active === i ? "bg-muted/70" : ""}`}>
              <div className="flex h-full w-4/5 items-end justify-center gap-0.5">
              <div className="min-w-0 max-w-6 flex-1 rounded-t bg-chart-income" style={{ height: `${axis.percent(p.incomeCents)}%` }} />
              <div className="min-w-0 max-w-6 flex-1 rounded-t bg-chart-expense" style={{ height: `${axis.percent(p.expenseCents)}%` }} />
              </div>
            </div>
          ))}
        </div>
        {active !== null && (
          <Tooltip index={active} count={points.length} title={formatDay(points[active].month, "month")} rows={[
            { label: "Ingresos", value: formatMoney(points[active].incomeCents, currency), color: "var(--chart-income)" },
            { label: "Gastos", value: formatMoney(points[active].expenseCents, currency), color: "var(--chart-expense)" },
            { label: "Resultado", value: formatMoney(points[active].incomeCents - points[active].expenseCents, currency, { sign: true }) },
          ]} />
        )}
      </Frame>
      <MonthLabels points={points} />
      <DataTable points={points} currency={currency} columns={[["Ingresos", (p) => p.incomeCents], ["Gastos", (p) => p.expenseCents], ["Resultado", (p) => p.incomeCents - p.expenseCents]]} />
    </figure>
  );
}

export function BalanceChart({ points, currency }: { points: Point[]; currency: Currency }) {
  const [active, setActive] = useState<number | null>(null);
  const axis = scale(points.map((p) => p.balanceCents));
  const x = (i: number) => ((i + 0.5) / points.length) * 100;
  const y = (p: Point) => 100 - axis.percent(p.balanceCents);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p)}`).join("");
  const zero = 100 - axis.percent(0);
  const shown = active ?? points.length - 1;
  return (
    <figure>
      <Frame {...axis} currency={currency}>
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          <path d={`${line}L${x(points.length - 1)},${zero}L${x(0)},${zero}Z`} fill="var(--chart-income)" opacity={0.1} />
          <path d={line} fill="none" stroke="var(--chart-income)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {active !== null && <span aria-hidden className="absolute inset-y-0 border-l border-input" style={{ left: `${x(active)}%` }} />}
        <span aria-hidden className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-chart-income" style={{ left: `${x(shown)}%`, top: `${y(points[shown])}%` }} />
        <div className="relative flex h-full" onPointerLeave={() => setActive(null)}>
          {points.map((p, i) => (
            <div key={p.month} tabIndex={0} role="img" aria-label={`${formatDay(p.month, "month")}: ${formatMoney(p.balanceCents, currency)}`} className="h-full flex-1"
              onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)} />
          ))}
        </div>
        {active !== null && <Tooltip index={active} count={points.length} title={formatDay(points[active].month, "month")} rows={[{ label: "en tus cuentas", value: formatMoney(points[active].balanceCents, currency), color: "var(--chart-income)" }]} />}
      </Frame>
      <MonthLabels points={points} />
      <DataTable points={points} currency={currency} columns={[["Saldo", (p) => p.balanceCents]]} />
    </figure>
  );
}

/** Barras horizontales de un solo color: la longitud dice el importe y el texto, el nombre. */
export function CategoryBars({ items, currency }: { items: { name: string; cents: number }[]; currency: Currency }) {
  const max = Math.max(1, ...items.map((i) => i.cents));
  const total = items.reduce((sum, i) => sum + i.cents, 0);
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.name}>
          <div className="mb-1 flex justify-between gap-3 text-sm">
            <span className="truncate">{item.name}</span>
            <span className="whitespace-nowrap tabular"><strong className="font-semibold">{formatMoney(item.cents, currency)}</strong> <span className="text-muted-foreground">{Math.round((item.cents / total) * 100)} %</span></span>
          </div>
          <div aria-hidden className="h-2.5"><div className="h-full min-w-1 rounded-r bg-chart-expense" style={{ width: `${(item.cents / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}
