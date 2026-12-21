import { HandCoins, Pencil, Plus, Trash2 } from "lucide-react";
import { DEBT_KINDS } from "@/components/app/labels";
import { EmptyState, Money, PageHeader, Stat } from "@/components/app/shared";
import { DebtDialog, DebtPaymentDialog } from "@/components/forms/dialogs";
import { ConfirmDialog } from "@/components/forms/form-dialog";
import { Button } from "@/components/ui/button";
import { Badge, Card, ProgressBar } from "@/components/ui/card";
import type { Debt } from "@/db/schema";
import { addMonths, formatDay, relativeDay } from "@/lib/finance/dates";
import { monthlyInterest, projectDebt } from "@/lib/finance/debt";
import { sumIn } from "@/lib/finance/money";
import { deleteDebt } from "@/server/actions/planning";
import { getRates } from "@/server/fx";
import { pageContext } from "@/server/page";
import { getDebts } from "@/server/queries";

export const metadata = { title: "Deudas y financiación" };

function DebtCard({ debt: d, today }: { debt: Debt; today: string }) {
  const paid = ((d.principalCents - d.balanceCents) / d.principalCents) * 100;
  const projection = projectDebt(d.balanceCents, d.annualRateBps, d.installmentCents);
  return (
    <Card aria-label={d.name}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1"><h2 className="truncate font-semibold">{d.name}</h2><p className="text-xs text-muted-foreground">{DEBT_KINDS[d.kind]}{d.lender && ` · ${d.lender}`}{d.annualRateBps > 0 && ` · ${String(d.annualRateBps / 100).replace(".", ",")} % anual`}</p></div>
        {d.balanceCents === 0 ? <Badge tone="success">Saldada</Badge> : d.nextPaymentDate && d.nextPaymentDate < today && <Badge tone="error">Pago atrasado</Badge>}
        <DebtDialog debt={d} trigger={<Button variant="ghost" size="icon" aria-label={`Editar ${d.name}`}><Pencil /></Button>} />
        <ConfirmDialog title={`¿Eliminar ${d.name}?`} description="Los pagos que ya registraste siguen en tus movimientos." trigger={<Button variant="ghost" size="icon" aria-label={`Eliminar ${d.name}`}><Trash2 /></Button>} action={deleteDebt} values={{ id: d.id }} success="Deuda eliminada" />
      </div>
      <p className="mb-2 mt-4 flex justify-between gap-3"><span>Quedan <strong><Money cents={d.balanceCents} currency={d.currency} /></strong> <span className="text-muted-foreground">de <Money cents={d.principalCents} currency={d.currency} /></span></span><span className="whitespace-nowrap text-muted-foreground tabular">{Math.floor(paid)} % pagado</span></p>
      <ProgressBar value={paid} label={`Pagado de ${d.name}`} tone={d.balanceCents === 0 ? "success" : "primary"} />
      {d.balanceCents > 0 && (
        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-0.5 text-xs text-muted-foreground">
            <p>Cuota de <Money cents={d.installmentCents} currency={d.currency} />{d.nextPaymentDate && ` · próxima el ${formatDay(d.nextPaymentDate)} (${relativeDay(d.nextPaymentDate, today).toLowerCase()})`}</p>
            {projection ? (
              <p>Terminas en {formatDay(addMonths(d.nextPaymentDate ?? today, projection.months - 1), "month")}{projection.interestCents > 0 && <>, pagando <Money cents={projection.interestCents} currency={d.currency} /> de intereses</>}</p>
            ) : <p className="text-error">La cuota no cubre los intereses: la deuda no bajará.</p>}
          </div>
          <DebtPaymentDialog debt={d} interestCents={monthlyInterest(d.balanceCents, d.annualRateBps)} trigger={<Button variant="outline" size="sm" aria-label={`Registrar pago de ${d.name}`}>Registrar pago</Button>} />
        </div>
      )}
    </Card>
  );
}

export default async function DebtsPage() {
  const ctx = await pageContext();
  const [debts, { rates }] = await Promise.all([getDebts(ctx), getRates()]);
  const open = debts.filter((d) => d.balanceCents > 0);
  const add = <DebtDialog trigger={<Button><Plus aria-hidden />Añadir deuda</Button>} />;
  return (
    <>
      <PageHeader title="Deudas y financiación" description="Préstamos, compras a plazos y lo que le debes a alguien.">{debts.length > 0 && add}</PageHeader>
      {debts.length === 0 ? <EmptyState icon={HandCoins} title="Sin deudas registradas" action={add}>Si tienes alguna, añádela para saber cuándo terminarás de pagarla y cuánto te cuestan los intereses.</EmptyState> : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2">
            <Stat label="Total pendiente"><Money cents={sumIn(ctx.baseCurrency, open.map((d) => ({ cents: d.balanceCents, currency: d.currency })), rates).cents} currency={ctx.baseCurrency} /></Stat>
            <Stat label="Cuotas al mes"><Money cents={sumIn(ctx.baseCurrency, open.map((d) => ({ cents: Math.min(d.installmentCents, d.balanceCents), currency: d.currency })), rates).cents} currency={ctx.baseCurrency} /></Stat>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">{debts.map((d) => <DebtCard key={d.id} debt={d} today={ctx.today} />)}</div>
        </>
      )}
    </>
  );
}
