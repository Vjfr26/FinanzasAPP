import { CheckCheck, Download, FileText, Pencil, Plus, Trash2, Undo2 } from "lucide-react";
import { EmptyState, Money, PageHeader, Stat } from "@/components/app/shared";
import { InvoiceDialog, InvoicePaymentDialog } from "@/components/forms/dialogs";
import { ActionButton, ConfirmDialog } from "@/components/forms/form-dialog";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardTitle } from "@/components/ui/card";
import { formatDay, relativeDay } from "@/lib/finance/dates";
import { sumIn } from "@/lib/finance/money";
import { deleteInvoice, setInvoicePaid } from "@/server/actions/invoices";
import { getRates } from "@/server/fx";
import { pageContext } from "@/server/page";
import { getInvoices, type InvoiceView } from "@/server/queries";

export const metadata = { title: "Facturas" };

function InvoiceRow({ invoice: i, today }: { invoice: InvoiceView; today: string }) {
  const paid = i.status === "PAID";
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
      <div className="min-w-44 flex-1">
        <p className="font-medium">{i.provider}</p>
        <p className="text-xs text-muted-foreground">N.º {i.number} · {formatDay(i.issueDate)}{!paid && i.dueDate && ` · vence el ${formatDay(i.dueDate)} (${relativeDay(i.dueDate, today).toLowerCase()})`}</p>
      </div>
      <Badge tone={paid ? "success" : i.overdue ? "error" : "warning"}>{paid ? "Pagada" : i.overdue ? "Vencida" : "Pendiente"}</Badge>
      <Money cents={i.amountCents} currency={i.currency} className="font-semibold" />
      <div className="flex items-center">
        {!paid && <InvoicePaymentDialog invoice={i} trigger={<Button size="sm" variant="outline" className="mr-1" aria-label={`Pagar ${i.provider} ${i.number}`}>Pagar</Button>} />}
        {!paid && <ActionButton variant="ghost" size="icon" title="Ya la pagué: marcar sin crear un gasto" aria-label={`Marcar como pagada sin crear un gasto: ${i.provider} ${i.number}`} action={setInvoicePaid} values={{ id: i.id, paid: true }} success="Marcada como pagada"><CheckCheck /></ActionButton>}
        {paid && <ConfirmDialog title="¿Volver a dejarla pendiente?" description={i.transactionId ? "Se eliminará también el gasto que se creó al pagarla." : "Aparecerá otra vez entre las facturas por pagar."} danger={false} confirmLabel="Dejar pendiente" trigger={<Button variant="ghost" size="icon" aria-label={`Dejar pendiente ${i.provider} ${i.number}`}><Undo2 /></Button>} action={setInvoicePaid} values={{ id: i.id, paid: false }} success="Factura pendiente de nuevo" />}
        {i.hasFile && <Button asChild variant="ghost" size="icon"><a href={`/api/invoices/${i.id}/file`} download aria-label={`Descargar el PDF de ${i.provider} ${i.number}`}><Download /></a></Button>}
        {!i.transactionId && <InvoiceDialog invoice={i} trigger={<Button variant="ghost" size="icon" aria-label={`Editar ${i.provider} ${i.number}`}><Pencil /></Button>} />}
        <ConfirmDialog title="¿Eliminar esta factura?" description={`Se borrará la factura${i.hasFile ? " y su PDF" : ""}. ${i.transactionId ? "El gasto que ya registraste se conserva." : "No se puede deshacer."}`} trigger={<Button variant="ghost" size="icon" aria-label={`Eliminar ${i.provider} ${i.number}`}><Trash2 /></Button>} action={deleteInvoice} values={{ id: i.id }} success="Factura eliminada" />
      </div>
    </li>
  );
}

export default async function InvoicesPage() {
  const ctx = await pageContext();
  const [invoices, { rates }] = await Promise.all([getInvoices(ctx), getRates()]);
  const pending = invoices.filter((i) => i.status === "PENDING");
  const paid = invoices.filter((i) => i.status === "PAID");
  const total = (list: InvoiceView[]) => sumIn(ctx.baseCurrency, list.map((i) => ({ cents: i.amountCents, currency: i.currency })), rates).cents;
  const add = <InvoiceDialog trigger={<Button><Plus aria-hidden />Añadir factura</Button>} />;
  return (
    <>
      <PageHeader title="Facturas" description="Guarda tus facturas, sabe cuándo vencen y apunta el gasto al pagarlas.">{invoices.length > 0 && add}</PageHeader>
      {invoices.length === 0 ? (
        <EmptyState icon={FileText} title="Todavía no hay facturas" action={add}>Añádelas a mano con su PDF, o conéctalas automáticamente con una clave de API desde Configuración.</EmptyState>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2">
            <Stat label="Por pagar" note={`${pending.length} ${pending.length === 1 ? "factura" : "facturas"}`}><Money cents={total(pending)} currency={ctx.baseCurrency} /></Stat>
            <Stat label="Vencidas" note={`${pending.filter((i) => i.overdue).length} sin pagar a tiempo`}><Money cents={total(pending.filter((i) => i.overdue))} currency={ctx.baseCurrency} /></Stat>
          </div>
          <Card className="mb-6"><CardTitle>Por pagar</CardTitle>{pending.length === 0 ? <p className="text-muted-foreground">Estás al día.</p> : <ul className="divide-y">{pending.map((i) => <InvoiceRow key={i.id} invoice={i} today={ctx.today} />)}</ul>}</Card>
          {paid.length > 0 && <Card><CardTitle>Pagadas</CardTitle><ul className="divide-y">{paid.map((i) => <InvoiceRow key={i.id} invoice={i} today={ctx.today} />)}</ul></Card>}
        </>
      )}
    </>
  );
}
