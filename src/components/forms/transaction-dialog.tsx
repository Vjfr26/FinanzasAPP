"use client";

import { useState, type ReactNode } from "react";
import { useAppData } from "@/components/app/data";
import type { Transaction, TransactionType } from "@/db/schema";
import { centsToInput } from "@/lib/finance/money";
import { cn } from "@/lib/utils";
import { saveTransaction } from "@/server/actions/transactions";
import { MoneyField, SelectField, TextArea, TextField } from "./fields";
import { FormDialog } from "./form-dialog";

const TYPES: [TransactionType, string][] = [["EXPENSE", "Gasto"], ["INCOME", "Ingreso"], ["TRANSFER", "Transferencia"]];

/** Cuentas en un desplegable. Las archivadas solo aparecen si ya estaban elegidas. */
export function AccountOptions({ selected, currency }: { selected?: string | null; currency?: string }) {
  const { accounts } = useAppData();
  return accounts
    .filter((a) => (!a.archived || a.id === selected) && (!currency || a.currency === currency))
    .map((a) => <option key={a.id} value={a.id}>{a.name} ({a.currency})</option>);
}

export function CategoryOptions({ kind }: { kind: "INCOME" | "EXPENSE" }) {
  const { categories } = useAppData();
  return (
    <>
      <option value="">Sin categoría</option>
      {categories.filter((c) => c.kind === kind).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
    </>
  );
}

function Fields({ transaction: t }: { transaction?: Transaction }) {
  const { accounts, today } = useAppData();
  const open = accounts.filter((a) => !a.archived);
  const [type, setType] = useState<TransactionType>(t?.type ?? "EXPENSE");
  const [from, setFrom] = useState(t?.accountId ?? open[0]?.id ?? "");
  const [to, setTo] = useState(t?.toAccountId ?? "");
  const source = accounts.find((a) => a.id === from);
  const target = accounts.find((a) => a.id === to);
  const transfer = type === "TRANSFER";
  return (
    <>
      <fieldset className="grid grid-cols-3 rounded-lg bg-muted p-1">
        <legend className="sr-only">Tipo de movimiento</legend>
        {TYPES.map(([value, label]) => (
          <label key={value} className={cn("cursor-pointer rounded-md py-2 text-center font-medium has-focus-visible:outline-2 has-focus-visible:outline-link", type === value ? "bg-card shadow-sm" : "text-muted-foreground")}>
            <input type="radio" name="type" value={value} checked={type === value} onChange={() => setType(value)} className="sr-only" />{label}
          </label>
        ))}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <MoneyField name="amount" label="Importe" currency={source?.currency} defaultValue={t && centsToInput(t.amountCents)} autoFocus />
        <TextField name="date" label="Fecha" type="date" defaultValue={t?.date ?? today} />
      </div>
      <TextField name="description" label="Descripción" maxLength={200} placeholder={transfer ? "Ej. Traspaso a ahorro" : type === "INCOME" ? "Ej. Nómina" : "Ej. Compra semanal"} defaultValue={t?.description} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField name="accountId" label={transfer ? "Sale de" : "Cuenta"} value={from} onChange={(e) => setFrom(e.target.value)}>
          <AccountOptions selected={t?.accountId} />
        </SelectField>
        {transfer ? (
          <SelectField name="toAccountId" label="Llega a" value={to} onChange={(e) => setTo(e.target.value)}>
            <option value="">Elige una cuenta</option>
            {accounts.filter((a) => a.id !== from && (!a.archived || a.id === t?.toAccountId)).map((a) => <option key={a.id} value={a.id}>{a.name} ({a.currency})</option>)}
          </SelectField>
        ) : (
          <SelectField key={type} name="categoryId" label="Categoría" defaultValue={t?.type === type ? (t.categoryId ?? "") : ""}><CategoryOptions kind={type} /></SelectField>
        )}
      </div>
      {transfer && source && target && source.currency !== target.currency && (
        <MoneyField name="toAmount" label="Importe que llega" currency={target.currency} hint="Las cuentas usan monedas distintas: escribe lo que se recibió de verdad." defaultValue={t?.toAmountCents ? centsToInput(t.toAmountCents) : ""} />
      )}
      <TextArea name="notes" label="Notas (opcional)" maxLength={1000} defaultValue={t?.notes ?? ""} />
    </>
  );
}

export function TransactionDialog({ transaction, trigger }: { transaction?: Transaction; trigger: ReactNode }) {
  return (
    <FormDialog title={transaction ? "Editar movimiento" : "Añadir movimiento"} trigger={trigger} action={saveTransaction} values={transaction && { id: transaction.id }} success={transaction ? "Movimiento actualizado" : "Movimiento guardado"}>
      <Fields transaction={transaction} />
    </FormDialog>
  );
}
