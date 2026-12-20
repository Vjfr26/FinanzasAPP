import { Download } from "lucide-react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/app/shared";
import { LegalLinks } from "@/components/app/legal";
import { SubscriptionCard } from "@/components/app/subscription-card";
import { ConfirmDialog } from "@/components/forms/form-dialog";
import { DeleteAccountForm, OtherSessionsButton, PasswordForm, PreferencesForm, ProfileForm, TokenForm, TwoFactorSettings } from "@/components/forms/settings-forms";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardTitle } from "@/components/ui/card";
import { auth } from "@/lib/auth";
import { formatDay } from "@/lib/finance/dates";
import { mailEnabled } from "@/lib/mail";
import { deleteToken } from "@/server/actions/settings";
import { billingEnabled, getPlan, priceLabel, refreshPlan } from "@/server/billing";
import { getSession } from "@/server/context";
import { pageContext, type SearchParams } from "@/server/page";
import { getTokens, wantsReminders } from "@/server/queries";

export const metadata = { title: "Configuración" };

const NAMES: [RegExp, string][] = [[/Edg\//, "Edge"], [/OPR\//, "Opera"], [/Firefox\//, "Firefox"], [/Chrome\//, "Chrome"], [/Safari\//, "Safari"]];
const SYSTEMS: [RegExp, string][] = [[/Android/, "Android"], [/iPhone|iPad/, "iPhone o iPad"], [/Windows/, "Windows"], [/Mac OS/, "Mac"], [/Linux/, "Linux"]];
const device = (agent: string | null | undefined) => {
  const find = (list: [RegExp, string][]) => list.find(([pattern]) => pattern.test(agent ?? ""))?.[1];
  return [find(NAMES), find(SYSTEMS)].filter(Boolean).join(" en ") || "Dispositivo desconocido";
};

async function Subscription({ userId, holder, local }: { userId: string; holder: string; local: (date: Date) => string }) {
  const [plan, price] = await Promise.all([getPlan(userId), priceLabel()]);
  return plan.state === "free" ? null : <SubscriptionCard plan={plan} price={price} until={plan.renewsOn && local(plan.renewsOn)} withdrawUntil={plan.withdrawUntil && local(plan.withdrawUntil)} holder={holder} />;
}

export default async function SettingsPage({ searchParams }: { searchParams: SearchParams }) {
  const ctx = await pageContext();
  if (billingEnabled() && (await searchParams).suscripcion === "lista") {
    await refreshPlan(ctx.userId).catch(() => {}); // si Stripe no responde, llegará su aviso
    redirect("/settings#suscripcion");
  }
  const requestHeaders = await headers();
  const [reminders, session, sessions, logins, tokens] = await Promise.all([
    mailEnabled() ? wantsReminders(ctx) : null, getSession(), auth().api.listSessions({ headers: requestHeaders }), auth().api.listUserAccounts({ headers: requestHeaders }), getTokens(ctx),
  ]);
  const hasPassword = logins.some((l) => l.providerId === "credential");
  const local = (date: Date) => formatDay(new Intl.DateTimeFormat("en-CA", { timeZone: ctx.timeZone }).format(date));
  return (
    <>
      <PageHeader title="Configuración" description="Tu perfil, tu seguridad y tus datos." />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card><CardTitle>Perfil</CardTitle><ProfileForm name={session!.user.name} email={session!.user.email} /></Card>
        <Card><CardTitle>Preferencias</CardTitle><PreferencesForm baseCurrency={ctx.baseCurrency} timeZone={ctx.timeZone} reminders={reminders} /></Card>
        <Subscription userId={ctx.userId} holder={`${session!.user.name} (${session!.user.email})`} local={local} />

        <Card id="seguridad" className="scroll-mt-20">
          <CardTitle action={session!.user.twoFactorEnabled ? <Badge tone="success">Activada</Badge> : <Badge>Desactivada</Badge>}>Verificación en dos pasos</CardTitle>
          {hasPassword ? <TwoFactorSettings enabled={Boolean(session!.user.twoFactorEnabled)} /> : <p className="text-muted-foreground">Entras con Google: activa la verificación en dos pasos en tu cuenta de Google.</p>}
        </Card>
        <Card>
          <CardTitle>Contraseña</CardTitle>
          {hasPassword ? <PasswordForm /> : <p className="text-muted-foreground">Entras con Google, así que no tienes una contraseña aquí.</p>}
        </Card>
        <Card>
          <CardTitle action={sessions.length > 1 && <OtherSessionsButton />}>Dispositivos con la sesión abierta</CardTitle>
          <ul className="divide-y">
            {sessions.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                <span><span className="block font-medium">{device(s.userAgent)}</span><span className="text-xs text-muted-foreground">Último uso: {local(s.updatedAt)}</span></span>
                {s.id === session!.session.id && <Badge tone="accent">Este dispositivo</Badge>}
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardTitle>Conexión de facturas (avanzado)</CardTitle>
          <p className="mb-4 text-muted-foreground">Crea una clave para que un programa tuyo envíe facturas a la app. Solo permite añadir facturas: no puede leer tus datos.</p>
          {tokens.length > 0 && (
            <ul className="mb-4 divide-y">
              {tokens.map((t) => (
                <li key={t.id} className="flex items-center gap-3 py-2">
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium">{t.name}</span><span className="text-xs text-muted-foreground">Termina en {t.hint} · {t.lastUsedAt ? `usada el ${local(t.lastUsedAt)}` : "sin usar"}</span></span>
                  <ConfirmDialog title={`¿Eliminar la clave ${t.name}?`} description="El programa que la use dejará de poder enviar facturas." trigger={<Button variant="ghost" size="sm" aria-label={`Eliminar la clave ${t.name}`}>Eliminar</Button>} action={deleteToken} values={{ id: t.id }} success="Clave eliminada" />
                </li>
              ))}
            </ul>
          )}
          <TokenForm />
        </Card>
        <Card>
          <CardTitle>Tus datos</CardTitle>
          <p className="mb-4 text-muted-foreground">Son tuyos: descárgalos cuando quieras.</p>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline"><a href="/api/export/transactions" download><Download aria-hidden />Movimientos (CSV)</a></Button>
            <Button asChild variant="outline"><a href="/api/export/all" download><Download aria-hidden />Todo (JSON)</a></Button>
          </div>
        </Card>
        <Card className="border-red-300 dark:border-red-900"><CardTitle>Eliminar la cuenta</CardTitle><DeleteAccountForm hasPassword={hasPassword} /></Card>
      </div>
      <LegalLinks className="mt-8 text-sm text-muted-foreground" />
    </>
  );
}
