import { Archive, ArchiveRestore, Pencil, Plus, Trash2, Wallet } from "lucide-react";
import Link from "next/link";
import { ACCOUNT_TYPES, SCOPES } from "@/components/app/labels";
import { EmptyState, Money, PageHeader } from "@/components/app/shared";
import { AccountDialog } from "@/components/forms/dialogs";
import { ActionButton, ConfirmDialog } from "@/components/forms/form-dialog";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/card";
import { deleteAccount, setAccountArchived } from "@/server/actions/accounts";
import { pageContext } from "@/server/page";
import { getAccounts, type AccountView } from "@/server/queries";

export const metadata = { title: "Cuentas" };

function AccountCard({ account }: { account: AccountView }) {
  const { balanceCents, inUse, ...row } = account;
  return (
    <Card className="flex flex-col" aria-label={account.name}>
      <div className="flex items-start gap-3">
        <span aria-hidden className="mt-1 h-10 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: account.color }} />
        <div className="min-w-0 flex-1"><h2 className="truncate font-semibold">{account.name}</h2><p className="text-xs text-muted-foreground">{ACCOUNT_TYPES[account.type]} · {account.currency}</p></div>
        {account.scope === "BUSINESS" && <Badge tone="accent">{SCOPES.BUSINESS}</Badge>}
      </div>
      <p className="my-4 text-2xl font-bold"><Money cents={balanceCents} currency={account.currency} className={balanceCents < 0 ? "text-error" : ""} /></p>
      <div className="mt-auto flex items-center gap-1 border-t pt-3">
        <Link href={`/transactions?cuenta=${account.id}`} className="mr-auto font-medium text-link hover:underline">Ver movimientos</Link>
        <AccountDialog account={row} trigger={<Button variant="ghost" size="icon" aria-label={`Editar ${account.name}`}><Pencil /></Button>} />
        {account.archived ? (
          <ActionButton variant="ghost" size="icon" aria-label={`Recuperar ${account.name}`} action={setAccountArchived} values={{ id: account.id, archived: false }} success="Cuenta recuperada"><ArchiveRestore /></ActionButton>
        ) : inUse ? (
          <ConfirmDialog title={`¿Archivar ${account.name}?`} description="Dejará de aparecer en los formularios y se pausarán sus pagos recurrentes. Su historial y su saldo se conservan, y puedes recuperarla cuando quieras." danger={false} confirmLabel="Archivar" trigger={<Button variant="ghost" size="icon" aria-label={`Archivar ${account.name}`}><Archive /></Button>} action={setAccountArchived} values={{ id: account.id, archived: true }} success="Cuenta archivada" />
        ) : (
          <ConfirmDialog title={`¿Eliminar ${account.name}?`} description="Esta cuenta no tiene movimientos. No se puede deshacer." trigger={<Button variant="ghost" size="icon" aria-label={`Eliminar ${account.name}`}><Trash2 /></Button>} action={deleteAccount} values={{ id: account.id }} success="Cuenta eliminada" />
        )}
      </div>
    </Card>
  );
}

export default async function AccountsPage() {
  const accounts = await getAccounts(await pageContext());
  const add = <AccountDialog trigger={<Button><Plus aria-hidden />Añadir cuenta</Button>} />;
  const archived = accounts.filter((a) => a.archived);
  return (
    <>
      <PageHeader title="Cuentas" description="Tus bancos, tarjetas, efectivo e inversiones.">{accounts.length > 0 && add}</PageHeader>
      {accounts.length === 0 && <EmptyState icon={Wallet} title="Añade tu primera cuenta" action={add}>Puede ser un banco, una tarjeta o el efectivo que llevas encima.</EmptyState>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{accounts.filter((a) => !a.archived).map((a) => <AccountCard key={a.id} account={a} />)}</div>
      {archived.length > 0 && (
        <details className="mt-8">
          <summary className="cursor-pointer font-medium text-muted-foreground">Cuentas archivadas ({archived.length})</summary>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{archived.map((a) => <AccountCard key={a.id} account={a} />)}</div>
        </details>
      )}
    </>
  );
}
