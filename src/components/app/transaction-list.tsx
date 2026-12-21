import { ArrowLeftRight, Landmark, Pencil, Repeat, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/forms/form-dialog";
import { TransactionDialog } from "@/components/forms/transaction-dialog";
import { Button } from "@/components/ui/button";
import type { Category, Transaction } from "@/db/schema";
import { formatDay } from "@/lib/finance/dates";
import { deleteTransaction } from "@/server/actions/transactions";
import type { AccountView } from "@/server/queries";
import { CategoryIcon } from "./icons";
import { Money } from "./shared";

export function TransactionList({ rows, accounts, categories, editable = true }: { rows: Transaction[]; accounts: AccountView[]; categories: Category[]; editable?: boolean }) {
  const accountById = new Map(accounts.map((a) => [a.id, a]));
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  return (
    <ul className="divide-y">
      {rows.map((t) => {
        const account = accountById.get(t.accountId);
        const target = t.toAccountId ? accountById.get(t.toAccountId) : undefined;
        const category = t.categoryId ? categoryById.get(t.categoryId) : undefined;
        const transfer = t.type === "TRANSFER";
        return (
          <li key={t.id} className="flex items-center gap-3 py-3">
            {transfer ? (
              <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"><ArrowLeftRight className="size-4.5" /></span>
            ) : (
              <CategoryIcon icon={category?.icon ?? "tag"} color={category?.color ?? "#64748b"} />
            )}
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 font-medium">
                <span className="line-clamp-2 break-words sm:line-clamp-1">{t.description}</span>
                {t.ruleId && <Repeat className="size-3.5 shrink-0 text-muted-foreground" aria-label="Pago recurrente" />}
                {t.debtId && <Landmark className="size-3.5 shrink-0 text-muted-foreground" aria-label="Pago de una deuda" />}
              </p>
              <p className="text-xs text-muted-foreground sm:truncate">
                {formatDay(t.date)} · {transfer ? `${account?.name} → ${target?.name}` : `${category?.name ?? "Sin categoría"} · ${account?.name}`}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end sm:flex-row sm:items-center sm:gap-3">
            <Money cents={t.type === "EXPENSE" ? -t.amountCents : t.amountCents} currency={account?.currency ?? "EUR"} sign={!transfer} className={`font-semibold ${t.type === "INCOME" ? "text-success" : ""}`} />
            {editable && (
              <div className="-mr-2 flex sm:mr-0">
                <TransactionDialog transaction={t} trigger={<Button variant="ghost" size="icon" aria-label={`Editar ${t.description}`}><Pencil /></Button>} />
                <ConfirmDialog title="¿Eliminar este movimiento?" trigger={<Button variant="ghost" size="icon" aria-label={`Eliminar ${t.description}`}><Trash2 /></Button>} action={deleteTransaction} values={{ id: t.id }} success="Movimiento eliminado"
                  description={t.debtId ? "La deuda recuperará lo que este pago había descontado." : "Los saldos se recalcularán. Si era el pago de una factura, volverá a quedar pendiente."} />
              </div>
            )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
