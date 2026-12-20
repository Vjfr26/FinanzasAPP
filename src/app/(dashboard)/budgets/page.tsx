import { Pencil, PiggyBank, Plus, Trash2 } from "lucide-react";
import { CategoryIcon } from "@/components/app/icons";
import { EmptyState, Money, PageHeader } from "@/components/app/shared";
import { BudgetDialog } from "@/components/forms/dialogs";
import { ConfirmDialog } from "@/components/forms/form-dialog";
import { Button } from "@/components/ui/button";
import { Badge, Card, ProgressBar } from "@/components/ui/card";
import { formatDay } from "@/lib/finance/dates";
import { deleteBudget } from "@/server/actions/planning";
import { pageContext } from "@/server/page";
import { getBudgets } from "@/server/queries";

export const metadata = { title: "Presupuestos" };

export default async function BudgetsPage() {
  const ctx = await pageContext();
  const budgets = await getBudgets(ctx);
  const add = <BudgetDialog trigger={<Button><Plus aria-hidden />Añadir presupuesto</Button>} />;
  return (
    <>
      <PageHeader title="Presupuestos" description="Pon un límite a lo que gastas en cada categoría y te avisamos antes de pasarte.">{budgets.length > 0 && add}</PageHeader>
      {budgets.length === 0 && <EmptyState icon={PiggyBank} title="Crea tu primer presupuesto" action={add}>Empieza por la categoría en la que más se te va el dinero, por ejemplo restaurantes o compras.</EmptyState>}
      <div className="grid gap-4 md:grid-cols-2">
        {budgets.map((b) => {
          const used = (b.spentCents / b.amountCents) * 100;
          const left = b.amountCents - b.spentCents;
          return (
            <Card key={b.id} aria-label={b.category.name}>
              <div className="flex items-center gap-3">
                <CategoryIcon icon={b.category.icon} color={b.category.color} />
                <div className="min-w-0 flex-1"><h2 className="truncate font-semibold">{b.category.name}</h2><p className="text-xs text-muted-foreground first-letter:uppercase">{b.period === "MONTHLY" ? formatDay(ctx.today, "month") : `Año ${ctx.today.slice(0, 4)}`}</p></div>
                <BudgetDialog budget={b} trigger={<Button variant="ghost" size="icon" aria-label={`Editar presupuesto de ${b.category.name}`}><Pencil /></Button>} />
                <ConfirmDialog title={`¿Eliminar el presupuesto de ${b.category.name}?`} description="Tus gastos no cambian; solo dejarás de ver el límite." trigger={<Button variant="ghost" size="icon" aria-label={`Eliminar presupuesto de ${b.category.name}`}><Trash2 /></Button>} action={deleteBudget} values={{ id: b.id }} success="Presupuesto eliminado" />
              </div>
              <p className="mb-2 mt-5 flex justify-between gap-3"><span><strong><Money cents={b.spentCents} currency={b.currency} /></strong> <span className="text-muted-foreground">de <Money cents={b.amountCents} currency={b.currency} /></span></span><span className="text-muted-foreground tabular">{Math.round(used)} %</span></p>
              <ProgressBar value={used} label={`Presupuesto de ${b.category.name}`} tone={used > 100 ? "error" : used >= 80 ? "warning" : "primary"} />
              <div className="mt-2 flex min-h-5 items-center justify-between gap-3"><p className="text-xs text-muted-foreground">{left >= 0 ? <>Te quedan <Money cents={left} currency={b.currency} /></> : <>Te has pasado <Money cents={-left} currency={b.currency} /></>}</p>{used > 100 ? <Badge tone="error">Superado</Badge> : used >= 80 && <Badge tone="warning">Casi al límite</Badge>}</div>
            </Card>
          );
        })}
      </div>
    </>
  );
}
