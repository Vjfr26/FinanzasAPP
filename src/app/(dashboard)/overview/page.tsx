import { FileUp, Plus } from "lucide-react";
import Link from "next/link";
import { FlowChart } from "@/components/app/charts";
import { InsightList } from "@/components/app/insights";
import { EmptyState, LinkTabs, Money, PageHeader, readScope, scopeTabs, Stat } from "@/components/app/shared";
import { TransactionList } from "@/components/app/transaction-list";
import { TransactionDialog } from "@/components/forms/transaction-dialog";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardTitle, ProgressBar } from "@/components/ui/card";
import { formatDay, relativeDay } from "@/lib/finance/dates";
import { getSession } from "@/server/context";
import { pageContext, type SearchParams } from "@/server/page";
import { getAccounts, getCategories, getReport, getTransactions, getUpcoming } from "@/server/queries";

export const metadata = { title: "Resumen" };

const More = ({ href, children }: { href: string; children: string }) => <Link href={href} className="font-medium text-link hover:underline">{children}</Link>;

export default async function OverviewPage({ searchParams }: { searchParams: SearchParams }) {
  const ctx = await pageContext();
  const scope = readScope((await searchParams).ambito);
  const [session, report, upcoming, recent, accounts, categories] = await Promise.all([
    getSession(), getReport(ctx, 6, scope), getUpcoming(ctx, 30, scope), getTransactions(ctx, {}, 1, 6), getAccounts(ctx), getCategories(ctx),
  ]);
  const base = ctx.baseCurrency;
  const result = report.incomeCents - report.expenseCents;
  return (
    <>
      <PageHeader title={`Hola, ${session!.user.name.split(" ")[0]}`} description={`Así van tus finanzas en ${formatDay(ctx.today, "month")}.`}>
        <LinkTabs label="Ámbito" items={scopeTabs("/overview", {}, scope)} />
      </PageHeader>
      {report.missing.length > 0 && <p role="status" className="mb-4 rounded-lg bg-warning-soft px-4 py-3 text-warning">No hay tipo de cambio para {report.missing.join(", ")}: esos importes no están incluidos en los totales.</p>}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Dinero disponible" note="En bancos, efectivo, ahorro y tarjetas"><Money cents={report.availableCents} currency={base} /></Stat>
        <Stat label="Ingresos del mes"><Money cents={report.incomeCents} currency={base} /></Stat>
        <Stat label="Gastos del mes" note={<>Resultado: <Money cents={result} currency={base} sign /></>}><Money cents={report.expenseCents} currency={base} /></Stat>
        <Stat label="Patrimonio neto" note={report.liabilitiesCents > 0 ? <>Descontando <Money cents={report.liabilitiesCents} currency={base} /> de deudas</> : "Todo lo que tienes menos lo que debes"}><Money cents={report.netWorthCents} currency={base} /></Stat>
      </div>
      {report.usesConversion && report.ratesDate && <p className="mt-2 text-xs text-muted-foreground">Otras monedas convertidas a {base} con el tipo del Banco Central Europeo del {formatDay(report.ratesDate)}.</p>}

      {recent.total === 0 ? (
        <div className="mt-6">
          <EmptyState icon={Plus} title="Añade tu primer movimiento" action={<>
            <TransactionDialog trigger={<Button><Plus aria-hidden />Añadir movimiento</Button>} />
            <Button asChild variant="outline"><Link href="/transactions/importar"><FileUp aria-hidden />Importar del banco</Link></Button>
          </>}>Apunta un gasto o un ingreso, o sube el extracto de tu banco para empezar con todo tu historial.</EmptyState>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2"><CardTitle action={<More href="/reports">Ver informes</More>}>Ingresos y gastos</CardTitle><FlowChart points={report.series} currency={base} /></Card>
          <Card><CardTitle>Avisos</CardTitle><InsightList items={report.insights.slice(0, 5)} /></Card>
          <Card className="lg:col-span-2"><CardTitle action={<More href="/transactions">Ver todos</More>}>Últimos movimientos</CardTitle><TransactionList rows={recent.rows} accounts={accounts} categories={categories} editable={false} /></Card>
          <Card>
            <CardTitle action={<More href="/budgets">Gestionar</More>}>Presupuestos</CardTitle>
            {report.budgets.length === 0 ? <p className="text-muted-foreground">Pon un límite a una categoría y verás aquí cuánto te queda.</p> : (
              <ul className="space-y-4">
                {report.budgets.slice(0, 5).map((b) => {
                  const used = (b.spentCents / b.amountCents) * 100;
                  return (
                    <li key={b.id}>
                      <p className="mb-1.5 flex justify-between gap-3"><span className="truncate font-medium">{b.category.name}</span><span className="whitespace-nowrap text-muted-foreground tabular"><Money cents={b.spentCents} currency={b.currency} /> de <Money cents={b.amountCents} currency={b.currency} /></span></p>
                      <ProgressBar value={used} label={`Presupuesto de ${b.category.name}`} tone={used > 100 ? "error" : used >= 80 ? "warning" : "primary"} />
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      )}
      <Card className="mt-6">
        <CardTitle>Próximos 30 días</CardTitle>
        {upcoming.length === 0 ? <p className="text-muted-foreground">No hay cobros ni pagos previstos. Añade tus <More href="/servicios">servicios y pagos recurrentes</More> para verlos venir.</p> : (
          <ul className="divide-y">
            {upcoming.slice(0, 12).map((item) => (
              <li key={item.key}>
                <Link href={item.href} className="flex items-center gap-3 rounded-lg py-2.5 hover:bg-muted">
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium">{item.title}</span><span className="text-xs text-muted-foreground">{formatDay(item.date)} · {relativeDay(item.date, ctx.today)}</span></span>
                  <Badge tone={item.date < ctx.today ? "error" : "neutral"}>{item.date < ctx.today ? "Vencido" : item.source}</Badge>
                  <Money cents={item.kind === "INCOME" ? item.cents : -item.cents} currency={item.currency} sign className={`font-semibold ${item.kind === "INCOME" ? "text-success" : ""}`} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
