import { CalendarRange, Pause, Pencil, Play, Plus, Repeat, Trash2 } from "lucide-react";
import { frequencyText } from "@/components/app/labels";
import { EmptyState, Money, PageHeader, Stat } from "@/components/app/shared";
import { RuleDialog, SeasonDialog } from "@/components/forms/dialogs";
import { ActionButton, ConfirmDialog } from "@/components/forms/form-dialog";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardTitle } from "@/components/ui/card";
import { formatDay, relativeDay } from "@/lib/finance/dates";
import { sumIn } from "@/lib/finance/money";
import { deleteRule, deleteSeason, setRuleActive } from "@/server/actions/planning";
import { getRates } from "@/server/fx";
import { pageContext } from "@/server/page";
import { getRules, getSeasons, type RuleView } from "@/server/queries";

export const metadata = { title: "Servicios y suscripciones" };

function RuleList({ rules, today }: { rules: RuleView[]; today: string }) {
  return (
    <ul className="divide-y">
      {rules.map((r) => (
        <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
          <div className="min-w-40 flex-1">
            <p className="font-medium">{r.description}</p>
            <p className="text-xs text-muted-foreground">
              {frequencyText(r.frequency, r.interval)}{r.onlyInSeason && " · solo en temporada"}
              {r.next ? ` · próximo: ${formatDay(r.next)} (${relativeDay(r.next, today).toLowerCase()})` : r.active ? " · terminado" : ""}
            </p>
          </div>
          {!r.active && <Badge tone="warning">En pausa</Badge>}
          <Money cents={r.type === "INCOME" ? r.amountCents : -r.amountCents} currency={r.currency} sign className={`font-semibold ${r.type === "INCOME" ? "text-success" : ""}`} />
          <div className="flex">
            <ActionButton variant="ghost" size="icon" aria-label={`${r.active ? "Pausar" : "Reanudar"} ${r.description}`} action={setRuleActive} values={{ id: r.id, active: !r.active }} success={r.active ? "En pausa: no se registrarán más pagos" : "Reanudado desde hoy"}>{r.active ? <Pause /> : <Play />}</ActionButton>
            <RuleDialog rule={r} trigger={<Button variant="ghost" size="icon" aria-label={`Editar ${r.description}`}><Pencil /></Button>} />
            <ConfirmDialog title={`¿Eliminar ${r.description}?`} description="No se registrarán más pagos. Los que ya están en tus movimientos se conservan." trigger={<Button variant="ghost" size="icon" aria-label={`Eliminar ${r.description}`}><Trash2 /></Button>} action={deleteRule} values={{ id: r.id }} success="Eliminado" />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default async function ServicesPage() {
  const ctx = await pageContext();
  const [rules, seasons, { rates }] = await Promise.all([getRules(ctx), getSeasons(ctx), getRates()]);
  const subscriptions = rules.filter((r) => r.isSubscription);
  const others = rules.filter((r) => !r.isSubscription);
  const monthly = (list: RuleView[]) => sumIn(ctx.baseCurrency, list.filter((r) => r.active && r.next).map((r) => ({ cents: r.monthlyCents, currency: r.currency })), rates).cents;
  const total = monthly(subscriptions);
  return (
    <>
      <PageHeader title="Servicios y suscripciones" description="Lo que se paga o se cobra solo, cada cierto tiempo.">
        <RuleDialog trigger={<Button><Plus aria-hidden />Añadir servicio</Button>} />
        <RuleDialog subscription={false} trigger={<Button variant="outline"><Plus aria-hidden />Otro pago o ingreso fijo</Button>} />
      </PageHeader>
      {rules.length === 0 ? (
        <EmptyState icon={Repeat} title="Añade lo que pagas cada mes" action={<RuleDialog trigger={<Button><Plus aria-hidden />Añadir servicio</Button>} />}>Internet, streaming, alquiler, la nómina… Se apuntarán solos cuando toque y verás cuánto suman al año.</EmptyState>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <Stat label="Servicios al mes" note={`${subscriptions.filter((r) => r.active).length} activos`}><Money cents={total} currency={ctx.baseCurrency} /></Stat>
            <Stat label="Servicios al año"><Money cents={total * 12} currency={ctx.baseCurrency} /></Stat>
            <Stat label="Ingresos fijos al mes"><Money cents={monthly(others.filter((r) => r.type === "INCOME"))} currency={ctx.baseCurrency} /></Stat>
          </div>
          {subscriptions.length > 0 && <Card className="mb-6"><CardTitle>Servicios y suscripciones</CardTitle><RuleList rules={subscriptions} today={ctx.today} /></Card>}
          {others.length > 0 && <Card className="mb-6"><CardTitle>Otros pagos e ingresos fijos</CardTitle><RuleList rules={others} today={ctx.today} /></Card>}
        </>
      )}
      <Card className="mt-6">
        <CardTitle action={<SeasonDialog trigger={<Button variant="outline" size="sm"><CalendarRange aria-hidden />Añadir temporada</Button>} />}>Temporadas</CardTitle>
        {seasons.length === 0 ? <p className="text-muted-foreground">Si tu trabajo o negocio es de temporada, indica las fechas y elige qué pagos solo ocurren entonces.</p> : (
          <ul className="divide-y">
            {seasons.map((s) => (
              <li key={s.id} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1"><p className="font-medium">{s.name}</p><p className="text-xs text-muted-foreground">Del {formatDay(s.startDate)} al {formatDay(s.endDate)}</p></div>
                {s.startDate <= ctx.today && ctx.today <= s.endDate && <Badge tone="success">En curso</Badge>}
                <SeasonDialog season={s} trigger={<Button variant="ghost" size="icon" aria-label={`Editar ${s.name}`}><Pencil /></Button>} />
                <ConfirmDialog title={`¿Eliminar ${s.name}?`} description="Los pagos de temporada dejarán de registrarse en esas fechas." trigger={<Button variant="ghost" size="icon" aria-label={`Eliminar ${s.name}`}><Trash2 /></Button>} action={deleteSeason} values={{ id: s.id }} success="Temporada eliminada" />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
