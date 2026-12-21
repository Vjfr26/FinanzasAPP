import { ChartColumn, Download } from "lucide-react";
import { BalanceChart, CategoryBars, FlowChart } from "@/components/app/charts";
import { InsightList } from "@/components/app/insights";
import { EmptyState, LinkTabs, Money, PageHeader, readScope, scopeTabs, Stat } from "@/components/app/shared";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { pageContext, type SearchParams } from "@/server/page";
import { getReport } from "@/server/queries";

export const metadata = { title: "Informes" };

const PERIODS = [3, 6, 12, 24];
const TOP = 8;

export default async function ReportsPage({ searchParams }: { searchParams: SearchParams }) {
  const ctx = await pageContext();
  const params = await searchParams;
  const scope = readScope(params.ambito);
  const months = PERIODS.includes(Number(params.meses)) ? Number(params.meses) : 6;
  const report = await getReport(ctx, months, scope);
  const base = ctx.baseCurrency;
  const income = report.series.reduce((sum, m) => sum + m.incomeCents, 0);
  const expense = report.series.reduce((sum, m) => sum + m.expenseCents, 0);
  const ranked = report.byCategory.filter((c) => c.periodCents > 0).sort((a, b) => b.periodCents - a.periodCents);
  const rest = ranked.slice(TOP).reduce((sum, c) => sum + c.periodCents, 0);
  const bars = [...ranked.slice(0, TOP).map((c) => ({ name: c.name, cents: c.periodCents })), ...(rest > 0 ? [{ name: "Resto de categorías", cents: rest }] : [])];
  const ambito = typeof params.ambito === "string" ? params.ambito : "";
  return (
    <>
      <PageHeader title="Informes" description="En qué se va el dinero y cómo evoluciona.">
        <Button asChild variant="outline"><a href="/api/export/transactions" download><Download aria-hidden />Exportar a Excel (CSV)</a></Button>
      </PageHeader>
      <div className="mb-6 flex flex-wrap gap-3">
        <LinkTabs label="Periodo" items={PERIODS.map((m) => ({ label: `${m} meses`, href: `/reports?meses=${m}${ambito ? `&ambito=${ambito}` : ""}`, active: m === months }))} />
        <LinkTabs label="Ámbito" items={scopeTabs("/reports", { meses: String(months) }, scope)} />
      </div>
      {report.missing.length > 0 && <p role="status" className="mb-4 rounded-lg bg-warning-soft px-4 py-3 text-warning">No hay tipo de cambio para {report.missing.join(", ")}: esos importes no están incluidos en los totales.</p>}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Ingresos"><Money cents={income} currency={base} /></Stat>
        <Stat label="Gastos"><Money cents={expense} currency={base} /></Stat>
        <Stat label="Resultado"><Money cents={income - expense} currency={base} sign /></Stat>
        <Stat label="Ahorro" note="Parte de los ingresos que no gastas">{income > 0 ? `${Math.round(((income - expense) / income) * 100)} %` : "—"}</Stat>
      </div>
      {income === 0 && expense === 0 ? <EmptyState icon={ChartColumn} title="Aún no hay datos en este periodo">Cuando añadas movimientos verás aquí la evolución y el reparto de tus gastos.</EmptyState> : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card><CardTitle>Ingresos y gastos por mes</CardTitle><FlowChart points={report.series} currency={base} /></Card>
          <Card><CardTitle>Saldo de tus cuentas</CardTitle><BalanceChart points={report.series} currency={base} /></Card>
          <Card><CardTitle>Gastos por categoría</CardTitle>{bars.length > 0 ? <CategoryBars items={bars} currency={base} /> : <p className="text-muted-foreground">Sin gastos en este periodo.</p>}</Card>
          <Card><CardTitle>Avisos</CardTitle><InsightList items={report.insights} /></Card>
          <Card className="lg:col-span-2">
            <CardTitle>Este mes frente a lo habitual</CardTitle>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-b text-left text-muted-foreground"><th className="py-2 pr-4 font-medium">Categoría</th><th className="px-2 text-right font-medium">Este mes</th><th className="px-2 text-right font-medium">Media de 3 meses</th><th className="pl-2 text-right font-medium">Diferencia</th></tr></thead>
                <tbody>
                  {report.byCategory.filter((c) => c.monthCents > 0 || c.averageCents > 0).sort((a, b) => b.monthCents - a.monthCents).map((c) => (
                    <tr key={c.id ?? "none"} className="border-b last:border-0"><td className="py-2 pr-4">{c.name}</td><td className="px-2 text-right"><Money cents={c.monthCents} currency={base} /></td><td className="px-2 text-right"><Money cents={c.averageCents} currency={base} /></td><td className="pl-2 text-right"><Money cents={c.monthCents - c.averageCents} currency={base} sign /></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
