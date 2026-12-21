import { ChartLine, Plus, TrendingDown, TrendingUp } from "lucide-react";
import { EmptyState, Money, PageHeader, Stat } from "@/components/app/shared";
import { AccountDialog, ValuationDialog } from "@/components/forms/dialogs";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/card";
import { formatDay } from "@/lib/finance/dates";
import { sumIn } from "@/lib/finance/money";
import { getRates } from "@/server/fx";
import { pageContext } from "@/server/page";
import { getInvestments } from "@/server/queries";

export const metadata = { title: "Inversiones" };

const percent = (gain: number, contributed: number) => (contributed > 0 ? new Intl.NumberFormat("es-ES", { style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero" }).format(gain / contributed) : "—");

export default async function InvestmentsPage() {
  const ctx = await pageContext();
  const [investments, { rates }] = await Promise.all([getInvestments(ctx), getRates()]);
  const total = (pick: (i: (typeof investments)[number]) => number) => sumIn(ctx.baseCurrency, investments.map((i) => ({ cents: pick(i), currency: i.currency })), rates).cents;
  const value = total((i) => i.balanceCents);
  const contributed = total((i) => i.contributedCents);
  const add = <AccountDialog defaultType="INVESTMENT" trigger={<Button><Plus aria-hidden />Añadir inversión</Button>} />;
  return (
    <>
      <PageHeader title="Inversiones" description="Lo que has puesto y lo que vale hoy. La app no da consejos de inversión ni opera por ti.">{investments.length > 0 && add}</PageHeader>
      {investments.length === 0 ? <EmptyState icon={ChartLine} title="Registra tus inversiones" action={add}>Crea una cuenta por cada fondo, bróker o plan. Para aportar dinero, haz una transferencia desde tu banco; de vez en cuando, actualiza su valor.</EmptyState> : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <Stat label="Valor actual"><Money cents={value} currency={ctx.baseCurrency} /></Stat>
            <Stat label="Aportado"><Money cents={contributed} currency={ctx.baseCurrency} /></Stat>
            <Stat label="Ganancia o pérdida" note={`${percent(value - contributed, contributed)} sobre lo aportado`}><Money cents={value - contributed} currency={ctx.baseCurrency} sign /></Stat>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {investments.map((i) => {
              const gain = i.balanceCents - i.contributedCents;
              return (
                <Card key={i.id} aria-label={i.name}>
                  <div className="flex items-center gap-3">
                    <span aria-hidden className="h-9 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: i.color }} />
                    <h2 className="min-w-0 flex-1 truncate font-semibold">{i.name}</h2>
                    {gain !== 0 && <Badge tone={gain > 0 ? "success" : "error"}>{gain > 0 ? <TrendingUp className="size-3.5" aria-hidden /> : <TrendingDown className="size-3.5" aria-hidden />}{percent(gain, i.contributedCents)}</Badge>}
                  </div>
                  <p className="mt-4 text-2xl font-bold"><Money cents={i.balanceCents} currency={i.currency} /></p>
                  <p className="text-xs text-muted-foreground">Aportado: <Money cents={i.contributedCents} currency={i.currency} /> · Resultado: <Money cents={gain} currency={i.currency} sign /></p>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <p className="text-xs text-muted-foreground">{i.valuedOn ? `Valorada el ${formatDay(i.valuedOn)}` : "Sin valorar todavía"}</p>
                    <ValuationDialog account={{ id: i.id, name: i.name, currency: i.currency, balanceCents: i.balanceCents }} trigger={<Button variant="outline" size="sm" aria-label={`Actualizar valor de ${i.name}`}>Actualizar valor</Button>} />
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
