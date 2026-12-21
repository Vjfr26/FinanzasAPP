import { Goal as GoalIcon, Pencil, Plus, Trash2 } from "lucide-react";
import { EmptyState, Money, PageHeader } from "@/components/app/shared";
import { ContributeDialog, GoalDialog } from "@/components/forms/dialogs";
import { ConfirmDialog } from "@/components/forms/form-dialog";
import { Button } from "@/components/ui/button";
import { Badge, Card, ProgressBar } from "@/components/ui/card";
import type { Goal } from "@/db/schema";
import { daysBetween, formatDay } from "@/lib/finance/dates";
import { deleteGoal } from "@/server/actions/planning";
import { pageContext } from "@/server/page";
import { getGoals } from "@/server/queries";

export const metadata = { title: "Metas" };

function Pace({ goal, today }: { goal: Goal; today: string }) {
  const left = goal.targetCents - goal.savedCents;
  if (left <= 0) return <>¡Conseguido!</>;
  if (!goal.targetDate) return <>Te faltan <Money cents={left} currency={goal.currency} /></>;
  const days = daysBetween(today, goal.targetDate);
  if (days <= 0) return <>La fecha ya pasó. Te faltan <Money cents={left} currency={goal.currency} /></>;
  return <>Aparta <Money cents={Math.ceil(left / Math.max(1, days / 30.44))} currency={goal.currency} /> al mes para llegar el {formatDay(goal.targetDate)}</>;
}

export default async function GoalsPage() {
  const ctx = await pageContext();
  const goals = await getGoals(ctx);
  const add = <GoalDialog trigger={<Button><Plus aria-hidden />Añadir meta</Button>} />;
  return (
    <>
      <PageHeader title="Metas" description="Ahorra con un objetivo y mira cuánto te falta.">{goals.length > 0 && add}</PageHeader>
      {goals.length === 0 && <EmptyState icon={GoalIcon} title="¿Para qué quieres ahorrar?" action={add}>Un fondo de emergencia, un viaje, la entrada de una casa… Te diremos cuánto apartar cada mes.</EmptyState>}
      <div className="grid gap-4 md:grid-cols-2">
        {goals.map((g) => {
          const done = g.savedCents >= g.targetCents;
          return (
            <Card key={g.id} aria-label={g.name}>
              <div className="flex items-center gap-3">
                <span aria-hidden className="h-9 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: g.color }} />
                <h2 className="min-w-0 flex-1 truncate font-semibold">{g.name}</h2>
                {done && <Badge tone="success">Conseguida</Badge>}
                <GoalDialog goal={g} trigger={<Button variant="ghost" size="icon" aria-label={`Editar ${g.name}`}><Pencil /></Button>} />
                <ConfirmDialog title={`¿Eliminar la meta ${g.name}?`} description="Perderás el registro de lo que llevas ahorrado. Tus cuentas no cambian." trigger={<Button variant="ghost" size="icon" aria-label={`Eliminar ${g.name}`}><Trash2 /></Button>} action={deleteGoal} values={{ id: g.id }} success="Meta eliminada" />
              </div>
              <p className="mb-2 mt-5 flex justify-between gap-3"><span><strong><Money cents={g.savedCents} currency={g.currency} /></strong> <span className="text-muted-foreground">de <Money cents={g.targetCents} currency={g.currency} /></span></span><span className="text-muted-foreground tabular">{Math.floor((g.savedCents / g.targetCents) * 100)} %</span></p>
              <ProgressBar value={(g.savedCents / g.targetCents) * 100} label={`Progreso de ${g.name}`} tone={done ? "success" : "primary"} />
              <div className="mt-4 flex items-center justify-between gap-3"><p className="text-xs text-muted-foreground"><Pace goal={g} today={ctx.today} /></p><ContributeDialog goal={g} trigger={<Button variant="outline" size="sm">Aportar</Button>} /></div>
            </Card>
          );
        })}
      </div>
    </>
  );
}
