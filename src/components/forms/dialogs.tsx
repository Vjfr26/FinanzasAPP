"use client";

import { useState, type ReactNode } from "react";
import { useAppData } from "@/components/app/data";
import { CATEGORY_ICONS } from "@/components/app/icons";
import { ACCOUNT_TYPES, DEBT_KINDS, FREQUENCIES, SCOPES, WEEKENDS } from "@/components/app/labels";
import type { Account, Category, Currency, Debt, Goal, Season } from "@/db/schema";
import { centsToInput, formatMoney } from "@/lib/finance/money";
import { saveAccount, saveValuation } from "@/server/actions/accounts";
import { registerInvoicePayment, saveInvoice } from "@/server/actions/invoices";
import { contributeToGoal, registerDebtPayment, saveBudget, saveDebt, saveGoal, saveRule, saveSeason } from "@/server/actions/planning";
import { saveCategory } from "@/server/actions/transactions";
import type { BudgetView, InvoiceView, RuleView } from "@/server/queries";
import { CheckField, MoneyField, SelectField, TextField } from "./fields";
import { FormDialog } from "./form-dialog";
import { CurrencyOptions } from "./onboarding-form";
import { AccountOptions, CategoryOptions } from "./transaction-dialog";

const Row = ({ children }: { children: ReactNode }) => <div className="grid items-start gap-4 sm:grid-cols-2">{children}</div>;
const options = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>);
const byId = (item?: { id: string }) => item && { id: item.id };
const money = (cents: number | undefined) => (cents === undefined ? undefined : centsToInput(cents));
interface Props { trigger: ReactNode }

export function AccountDialog({ account, trigger, defaultType = "BANK" }: Props & { account?: Account; defaultType?: Account["type"] }) {
  const { baseCurrency } = useAppData();
  return (
    <FormDialog title={account ? "Editar cuenta" : "Añadir cuenta"} trigger={trigger} action={saveAccount} values={byId(account)} success="Cuenta guardada">
      <TextField name="name" label="Nombre" maxLength={80} placeholder="Ej. Banco principal" defaultValue={account?.name} autoFocus />
      <Row>
        <SelectField name="type" label="Tipo" defaultValue={account?.type ?? defaultType}>{options(ACCOUNT_TYPES)}</SelectField>
        <SelectField name="currency" label="Moneda" defaultValue={account?.currency ?? baseCurrency}><CurrencyOptions /></SelectField>
      </Row>
      <Row>
        <MoneyField name="initialBalance" label="Saldo inicial" hint="Lo que había antes del primer movimiento. En una tarjeta, escribe lo que debes en negativo." defaultValue={money(account?.initialBalanceCents) ?? "0,00"} />
        <SelectField name="scope" label="Uso" hint="Te permite ver por separado tu vida y tu negocio." defaultValue={account?.scope ?? "PERSONAL"}>{options(SCOPES)}</SelectField>
      </Row>
      <TextField name="color" label="Color" type="color" defaultValue={account?.color ?? "#4f46e5"} />
    </FormDialog>
  );
}

export function ValuationDialog({ account, trigger }: Props & { account: { id: string; name: string; currency: Currency; balanceCents: number } }) {
  const { today } = useAppData();
  return (
    <FormDialog title="Actualizar valor" description={`Cuánto vale hoy ${account.name}, según tu bróker o banco.`} trigger={trigger} action={saveValuation} values={{ accountId: account.id }} success="Valor actualizado">
      <Row>
        <MoneyField name="value" label="Valor actual" currency={account.currency} defaultValue={money(Math.max(0, account.balanceCents))} autoFocus />
        <TextField name="date" label="Fecha" type="date" max={today} defaultValue={today} />
      </Row>
    </FormDialog>
  );
}

export function CategoryDialog({ category, kind = "EXPENSE", trigger }: Props & { category?: Category; kind?: Category["kind"] }) {
  return (
    <FormDialog title={category ? "Editar categoría" : "Añadir categoría"} trigger={trigger} action={saveCategory} values={category && { id: category.id, kind: category.kind }} success="Categoría guardada">
      <TextField name="name" label="Nombre" maxLength={40} defaultValue={category?.name} autoFocus />
      {!category && <SelectField name="kind" label="Para" defaultValue={kind}><option value="EXPENSE">Gastos</option><option value="INCOME">Ingresos</option></SelectField>}
      <Row>
        <SelectField name="icon" label="Icono" defaultValue={category?.icon ?? "tag"}>{options(Object.fromEntries(Object.entries(CATEGORY_ICONS).map(([k, v]) => [k, v.label])))}</SelectField>
        <TextField name="color" label="Color" type="color" defaultValue={category?.color ?? "#4f46e5"} />
      </Row>
    </FormDialog>
  );
}

function RuleFields({ rule, subscription }: { rule?: RuleView; subscription: boolean }) {
  const { today, accounts } = useAppData();
  const [type, setType] = useState(rule?.type ?? "EXPENSE");
  const [account, setAccount] = useState(rule?.accountId ?? accounts.find((a) => !a.archived)?.id ?? "");
  const [start, setStart] = useState(rule?.startDate ?? today);
  return (
    <>
      <TextField name="description" label="Nombre" maxLength={200} placeholder={subscription ? "Ej. Internet, Netflix, gimnasio" : "Ej. Nómina, alquiler"} defaultValue={rule?.description} autoFocus />
      <Row>
        <SelectField name="type" label="Tipo" value={type} onChange={(e) => setType(e.target.value as typeof type)}><option value="EXPENSE">Gasto</option><option value="INCOME">Ingreso</option></SelectField>
        <MoneyField name="amount" label="Importe" currency={accounts.find((a) => a.id === account)?.currency} defaultValue={money(rule?.amountCents)} />
      </Row>
      <Row>
        <SelectField name="accountId" label="Cuenta" value={account} onChange={(e) => setAccount(e.target.value)}><AccountOptions selected={rule?.accountId} /></SelectField>
        <SelectField key={type} name="categoryId" label="Categoría" defaultValue={rule?.type === type ? (rule.categoryId ?? "") : ""}><CategoryOptions kind={type} /></SelectField>
      </Row>
      <Row>
        <SelectField name="frequency" label="Se repite" defaultValue={rule?.frequency ?? "MONTHLY"}>{options(FREQUENCIES)}</SelectField>
        <TextField name="startDate" label="Primer pago" type="date" value={start} onChange={(e) => setStart(e.target.value)} />
      </Row>
      {!rule && start < today && <CheckField name="includePast" label="Registrar también los pagos anteriores" hint="Si no lo marcas, solo se registrarán los próximos." />}
      {type === "EXPENSE" && <CheckField name="isSubscription" label="Es un servicio o una suscripción" hint="Se suma al total de lo que tienes contratado." defaultChecked={rule?.isSubscription ?? subscription} />}
      <details className="rounded-lg border p-3" open={rule ? rule.interval > 1 || Boolean(rule.endDate) || rule.onlyInSeason || rule.weekendAdjustment !== "NONE" : undefined}>
        <summary className="cursor-pointer font-medium">Más opciones</summary>
        <div className="mt-4 space-y-4">
          <Row>
            <TextField name="interval" label="Cada cuántas veces" type="number" min={1} max={365} hint="2 con «Cada semana» significa cada 2 semanas." defaultValue={rule?.interval ?? 1} />
            <TextField name="endDate" label="Termina el (opcional)" type="date" defaultValue={rule?.endDate ?? ""} />
          </Row>
          <SelectField name="weekendAdjustment" label="Si cae en fin de semana" defaultValue={rule?.weekendAdjustment ?? "NONE"}>{options(WEEKENDS)}</SelectField>
          <CheckField name="onlyInSeason" label="Solo durante mis temporadas" hint="Útil para trabajos o negocios de temporada." defaultChecked={rule?.onlyInSeason} />
        </div>
      </details>
    </>
  );
}

export function RuleDialog({ rule, subscription = true, trigger }: Props & { rule?: RuleView; subscription?: boolean }) {
  return (
    <FormDialog title={rule ? "Editar pago recurrente" : "Añadir pago recurrente"} description={rule ? "Los cambios se aplican a los próximos pagos. Los ya registrados no cambian." : "Se registrará solo cada vez que toque."} trigger={trigger} action={saveRule} values={byId(rule)} success="Guardado">
      <RuleFields rule={rule} subscription={subscription} />
    </FormDialog>
  );
}

export function SeasonDialog({ season, trigger }: Props & { season?: Season }) {
  return (
    <FormDialog title={season ? "Editar temporada" : "Añadir temporada"} description="Los pagos marcados como «solo durante mis temporadas» se registran únicamente entre estas fechas." trigger={trigger} action={saveSeason} values={byId(season)} success="Temporada guardada">
      <TextField name="name" label="Nombre" maxLength={80} placeholder="Ej. Verano 2027" defaultValue={season?.name} autoFocus />
      <Row>
        <TextField name="startDate" label="Empieza" type="date" defaultValue={season?.startDate} />
        <TextField name="endDate" label="Termina" type="date" defaultValue={season?.endDate} />
      </Row>
    </FormDialog>
  );
}

export function BudgetDialog({ budget, trigger }: Props & { budget?: BudgetView }) {
  const { categories, baseCurrency } = useAppData();
  return (
    <FormDialog title={budget ? "Editar presupuesto" : "Añadir presupuesto"} trigger={trigger} action={saveBudget} values={byId(budget)} success="Presupuesto guardado">
      <SelectField name="categoryId" label="Categoría" defaultValue={budget?.categoryId}>
        {categories.filter((c) => c.kind === "EXPENSE").map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </SelectField>
      <Row>
        <MoneyField name="amount" label="Límite" currency={baseCurrency} defaultValue={money(budget?.amountCents)} />
        <SelectField name="period" label="Periodo" defaultValue={budget?.period ?? "MONTHLY"}><option value="MONTHLY">Al mes</option><option value="YEARLY">Al año</option></SelectField>
      </Row>
    </FormDialog>
  );
}

export function GoalDialog({ goal, trigger }: Props & { goal?: Goal }) {
  const { baseCurrency, today } = useAppData();
  return (
    <FormDialog title={goal ? "Editar meta" : "Añadir meta"} trigger={trigger} action={saveGoal} values={byId(goal)} success="Meta guardada">
      <TextField name="name" label="¿Para qué ahorras?" maxLength={80} placeholder="Ej. Fondo de emergencia" defaultValue={goal?.name} autoFocus />
      <Row>
        <MoneyField name="target" label="Objetivo" defaultValue={money(goal?.targetCents)} />
        <MoneyField name="saved" label="Ya tienes" defaultValue={money(goal?.savedCents) ?? "0,00"} />
      </Row>
      <Row>
        <SelectField name="currency" label="Moneda" defaultValue={goal?.currency ?? baseCurrency}><CurrencyOptions /></SelectField>
        <TextField name="targetDate" label="Para cuándo (opcional)" type="date" min={today} defaultValue={goal?.targetDate ?? ""} />
      </Row>
      <TextField name="color" label="Color" type="color" defaultValue={goal?.color ?? "#4f46e5"} />
    </FormDialog>
  );
}

export function ContributeDialog({ goal, trigger }: Props & { goal: Goal }) {
  return (
    <FormDialog title="Aportar a la meta" description={`${goal.name}: llevas ${formatMoney(goal.savedCents, goal.currency)}. Para retirar, escribe el importe en negativo.`} trigger={trigger} action={contributeToGoal} values={{ id: goal.id }} success="Aportación guardada" submitLabel="Aportar">
      <MoneyField name="amount" label="Importe" currency={goal.currency} hint="Aparta el dinero dentro de la app; no mueve saldo entre tus cuentas." autoFocus />
    </FormDialog>
  );
}

export function DebtDialog({ debt, trigger }: Props & { debt?: Debt }) {
  const { baseCurrency } = useAppData();
  return (
    <FormDialog title={debt ? "Editar deuda" : "Añadir deuda"} trigger={trigger} action={saveDebt} values={byId(debt)} success="Deuda guardada">
      <TextField name="name" label="Nombre" maxLength={80} placeholder="Ej. Préstamo del coche" defaultValue={debt?.name} autoFocus />
      <Row>
        <SelectField name="kind" label="Tipo" defaultValue={debt?.kind ?? "LOAN"}>{options(DEBT_KINDS)}</SelectField>
        <TextField name="lender" label="A quién le debes (opcional)" maxLength={80} defaultValue={debt?.lender ?? ""} />
      </Row>
      <Row>
        <MoneyField name="principal" label="Importe inicial" defaultValue={money(debt?.principalCents)} />
        <MoneyField name="balance" label="Queda por pagar" defaultValue={money(debt?.balanceCents)} />
      </Row>
      <Row>
        <MoneyField name="installment" label="Cuota" hint="Lo que pagas cada mes." defaultValue={money(debt?.installmentCents)} />
        <TextField name="rate" label="Interés anual (%)" inputMode="decimal" placeholder="0" hint="El TIN de tu contrato. Déjalo en 0 si no hay." defaultValue={debt ? String(debt.annualRateBps / 100).replace(".", ",") : "0"} />
      </Row>
      <Row>
        <SelectField name="currency" label="Moneda" defaultValue={debt?.currency ?? baseCurrency}><CurrencyOptions /></SelectField>
        <TextField name="nextPaymentDate" label="Próximo pago" type="date" defaultValue={debt?.nextPaymentDate ?? ""} />
      </Row>
      <SelectField name="scope" label="Uso" defaultValue={debt?.scope ?? "PERSONAL"}>{options(SCOPES)}</SelectField>
    </FormDialog>
  );
}

export function DebtPaymentDialog({ debt, interestCents, trigger }: Props & { debt: Debt; interestCents: number }) {
  const { today } = useAppData();
  return (
    <FormDialog title="Registrar pago" description={`${debt.name}: quedan ${formatMoney(debt.balanceCents, debt.currency)}.`} trigger={trigger} action={registerDebtPayment} values={{ debtId: debt.id }} success="Pago registrado" submitLabel="Registrar pago">
      <Row>
        <MoneyField name="amount" label="Importe" currency={debt.currency} defaultValue={money(Math.min(debt.installmentCents, debt.balanceCents + interestCents))} autoFocus />
        <TextField name="date" label="Fecha" type="date" defaultValue={today} />
      </Row>
      <Row>
        <SelectField name="accountId" label="Pagado desde"><AccountOptions currency={debt.currency} /></SelectField>
        <SelectField name="categoryId" label="Categoría"><CategoryOptions kind="EXPENSE" /></SelectField>
      </Row>
      <MoneyField name="interest" label="Intereses incluidos" currency={debt.currency} hint="Calculado con tu interés anual. Cámbialo si tu recibo dice otra cosa." defaultValue={money(interestCents)} />
    </FormDialog>
  );
}

export function InvoiceDialog({ invoice, trigger }: Props & { invoice?: InvoiceView }) {
  const { baseCurrency, today } = useAppData();
  return (
    <FormDialog title={invoice ? "Editar factura" : "Añadir factura"} trigger={trigger} action={saveInvoice} values={byId(invoice)} success="Factura guardada">
      <Row>
        <TextField name="provider" label="Proveedor" maxLength={80} placeholder="Ej. MEO" defaultValue={invoice?.provider} autoFocus />
        <TextField name="number" label="Número de factura" maxLength={60} defaultValue={invoice?.number} />
      </Row>
      <Row>
        <MoneyField name="amount" label="Importe" defaultValue={money(invoice?.amountCents)} />
        <SelectField name="currency" label="Moneda" defaultValue={invoice?.currency ?? baseCurrency}><CurrencyOptions /></SelectField>
      </Row>
      <Row>
        <TextField name="issueDate" label="Fecha de emisión" type="date" defaultValue={invoice?.issueDate ?? today} />
        <TextField name="dueDate" label="Vence el (opcional)" type="date" defaultValue={invoice?.dueDate ?? ""} />
      </Row>
      <TextField name="file" label="PDF (opcional)" type="file" accept="application/pdf,.pdf" hint={invoice?.hasFile ? "Ya hay un PDF guardado. Elige otro para sustituirlo." : "Máximo 5 MB."} />
    </FormDialog>
  );
}

function InvoicePaymentFields({ invoice }: { invoice: InvoiceView }) {
  const { today, accounts } = useAppData();
  const open = accounts.filter((a) => !a.archived);
  const [selected, setSelected] = useState((open.find((a) => a.currency === invoice.currency) ?? open[0])?.id ?? "");
  const account = accounts.find((a) => a.id === selected);
  return (
    <>
      <Row>
        <SelectField name="accountId" label="Pagada desde" value={selected} onChange={(e) => setSelected(e.target.value)}><AccountOptions /></SelectField>
        <TextField name="date" label="Fecha de pago" type="date" defaultValue={today} />
      </Row>
      <SelectField name="categoryId" label="Categoría"><CategoryOptions kind="EXPENSE" /></SelectField>
      {account && account.currency !== invoice.currency && <MoneyField name="amount" label="Importe cargado" currency={account.currency} hint="La factura está en otra moneda: escribe lo que se cargó en tu cuenta." />}
    </>
  );
}

export function InvoicePaymentDialog({ invoice, trigger }: Props & { invoice: InvoiceView }) {
  return (
    <FormDialog title="Pagar factura" description={`${invoice.provider} · ${formatMoney(invoice.amountCents, invoice.currency)}. Se apuntará como gasto en la cuenta que elijas. La app no mueve dinero de tu banco.`} trigger={trigger} action={registerInvoicePayment} values={{ invoiceId: invoice.id }} success="Factura pagada y gasto registrado" submitLabel="Marcar como pagada">
      <InvoicePaymentFields invoice={invoice} />
    </FormDialog>
  );
}
