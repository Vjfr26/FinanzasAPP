import { ArrowLeftRight, Download, FileUp, Plus, Search } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { EmptyState, LinkTabs, PageHeader } from "@/components/app/shared";
import { TransactionList } from "@/components/app/transaction-list";
import { SelectField, TextField } from "@/components/forms/fields";
import { TransactionDialog } from "@/components/forms/transaction-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { readFilters } from "@/server/filters";
import { pageContext, type SearchParams } from "@/server/page";
import { getAccounts, getCategories, getTransactions } from "@/server/queries";

export const metadata = { title: "Movimientos" };

const TABS = [["Todos", ""], ["Ingresos", "ingresos"], ["Gastos", "gastos"], ["Transferencias", "transferencias"]] as const;

export default async function TransactionsPage({ searchParams }: { searchParams: SearchParams }) {
  const ctx = await pageContext();
  const params = await searchParams;
  const { filters, page } = readFilters(params);
  const [{ rows, total, pages }, accounts, categories] = await Promise.all([getTransactions(ctx, filters, page), getAccounts(ctx), getCategories(ctx)]);
  const current = Object.fromEntries(["tipo", "cuenta", "categoria", "q", "desde", "hasta"].map((k) => [k, typeof params[k] === "string" ? params[k] : ""]));
  const url = (path: string, changes: Record<string, string>) => {
    const query = new URLSearchParams(Object.entries({ ...current, ...changes }).filter(([, v]) => v));
    return query.size ? `${path}?${query}` : path;
  };
  const filtered = ["cuenta", "categoria", "q", "desde", "hasta"].some((k) => current[k]);
  return (
    <>
      <PageHeader title="Movimientos" description="Todo lo que entra, sale y se mueve entre tus cuentas.">
        <Button asChild variant="outline"><Link href="/transactions/importar"><FileUp aria-hidden />Importar del banco</Link></Button>
        <Button asChild variant="outline"><a href={url("/api/export/transactions", {})} download><Download aria-hidden />Exportar</a></Button>
      </PageHeader>
      <LinkTabs label="Tipo de movimiento" items={TABS.map(([label, tipo]) => ({ label, href: url("/transactions", { tipo, categoria: "" }), active: current.tipo === tipo }))} />
      <Card className="mt-4">
        {/* La clave reinicia los campos cuando cambia la dirección. */}
        <Form key={JSON.stringify(current)} action="/transactions" className="mb-4 space-y-4 border-b pb-5">
          {current.tipo && <input type="hidden" name="tipo" value={current.tipo} />}
          <div className="flex items-end gap-2">
            <TextField name="q" label="Buscar" type="search" placeholder="Descripción o nota" defaultValue={current.q} className="max-w-md flex-1" />
            <Button type="submit" variant="outline" className="h-11"><Search aria-hidden /><span className="sr-only sm:not-sr-only">Buscar</span></Button>
          </div>
          <details open={["cuenta", "categoria", "desde", "hasta"].some((k) => current[k])}>
            <summary className="w-fit cursor-pointer font-medium text-link">Más filtros</summary>
            <div className="mt-4 grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <SelectField name="cuenta" label="Cuenta" defaultValue={current.cuenta}><option value="">Todas</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</SelectField>
              <SelectField name="categoria" label="Categoría" defaultValue={current.categoria}>
                <option value="">Todas</option><option value="ninguna">Sin categoría</option>
                {categories.filter((c) => !filters.type || c.kind === filters.type).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </SelectField>
              <TextField name="desde" label="Desde" type="date" defaultValue={current.desde} />
              <TextField name="hasta" label="Hasta" type="date" defaultValue={current.hasta} />
              <Button type="submit" className="h-11">Aplicar filtros</Button>
            </div>
          </details>
          {filtered && <Button asChild variant="ghost" size="sm"><Link href={current.tipo ? `/transactions?tipo=${current.tipo}` : "/transactions"}>Quitar filtros</Link></Button>}
        </Form>
        {rows.length > 0 ? (
          <>
            <p className="text-xs text-muted-foreground">{total === 1 ? "1 movimiento" : `${total} movimientos`}</p>
            <TransactionList rows={rows} accounts={accounts} categories={categories} />
          </>
        ) : filtered || current.tipo ? (
          <p className="py-10 text-center text-muted-foreground">No hay movimientos que coincidan.</p>
        ) : (
          <EmptyState icon={ArrowLeftRight} title="Todavía no hay movimientos" action={<TransactionDialog trigger={<Button><Plus aria-hidden />Añadir movimiento</Button>} />}>Añade el primero a mano o importa el extracto de tu banco.</EmptyState>
        )}
        {pages > 1 && (
          <nav aria-label="Páginas" className="mt-4 flex items-center justify-between border-t pt-4">
            {page > 1 ? <Button asChild variant="outline" size="sm"><Link href={url("/transactions", { pagina: String(page - 1) })}>Más recientes</Link></Button> : <span />}
            <span className="text-muted-foreground">Página {page} de {pages}</span>
            {page < pages ? <Button asChild variant="outline" size="sm"><Link href={url("/transactions", { pagina: String(page + 1) })}>Más antiguos</Link></Button> : <span />}
          </nav>
        )}
      </Card>
    </>
  );
}
