"use client";

import { Copy } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import type { Currency } from "@/db/schema";
import { authClient, authMessage } from "@/lib/auth-client";
import { openBilling } from "@/server/actions/billing";
import { createToken, savePreferences } from "@/server/actions/settings";
import { CheckField, FormErrors, SelectField, TextField } from "./fields";
import { readForm, SubmitButton, useAction } from "./form-dialog";
import { CurrencyOptions, TimeZoneField } from "./onboarding-form";

type Failure = { code?: string; status?: number } | null;

/** Formulario contra el servicio de acceso. Devuelve null si todo fue bien o el texto del error. */
function AuthForm({ run, submit, danger, children }: { run: (data: FormData, form: HTMLFormElement) => Promise<{ error: Failure } | string | null>; submit: string; danger?: boolean; children: ReactNode }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setPending(true);
    setError("");
    try {
      const result = await run(new FormData(form), form);
      setError(typeof result === "string" ? result : result?.error ? authMessage(result.error) : "");
    } catch {
      setError("No hay conexión con el servidor. Inténtalo de nuevo.");
    }
    setPending(false);
  };
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {children}
      {error && <p role="alert" className="rounded-lg bg-error-soft px-3 py-2 text-error">{error}</p>}
      <SubmitButton pending={pending} variant={danger ? "danger" : "primary"}>{submit}</SubmitButton>
    </form>
  );
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Copiado");
  } catch {
    toast.error("No se ha podido copiar. Selecciónalo y cópialo a mano.");
  }
}

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  return (
    <AuthForm submit="Guardar" run={async (data) => {
      const value = String(data.get("name")).trim();
      if (!value) return "Escribe tu nombre.";
      const { error } = await authClient.updateUser({ name: value });
      if (error) return { error };
      toast.success("Perfil guardado");
      router.refresh();
      return null;
    }}>
      <TextField name="name" label="Nombre" autoComplete="name" maxLength={80} defaultValue={name} />
      <TextField label="Correo electrónico" type="email" value={email} readOnly disabled />
    </AuthForm>
  );
}

/** `reminders` es null si la app no puede enviar correos. */
export function PreferencesForm({ baseCurrency, timeZone, reminders }: { baseCurrency: Currency; timeZone: string; reminders: boolean | null }) {
  const { run, pending, errors } = useAction(savePreferences, { success: "Preferencias guardadas" });
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(readForm(e.currentTarget)); }}>
      <FormErrors value={errors}>
        <SelectField name="baseCurrency" label="Moneda principal" hint="Los totales se convierten a ella con el tipo del Banco Central Europeo." defaultValue={baseCurrency}><CurrencyOptions /></SelectField>
        <TimeZoneField defaultValue={timeZone} />
        {reminders === null && <p role="status" className="rounded-lg bg-warning-soft px-4 py-3 text-sm text-warning">Los avisos por correo de lo que vence aún no están disponibles: falta configurar el envío de correos.</p>}
        {reminders !== null && <CheckField name="emailReminders" label="Avísame por correo de lo que vence" hint="Un resumen tres días antes de cada pago y cuando vence una factura o una cuota." defaultChecked={reminders} />}
      </FormErrors>
      <SubmitButton pending={pending}>Guardar</SubmitButton>
    </form>
  );
}

export function PasswordForm() {
  return (
    <AuthForm submit="Cambiar contraseña" run={async (data, form) => {
      const newPassword = String(data.get("newPassword"));
      if (newPassword.length < 10) return "La contraseña nueva debe tener al menos 10 caracteres.";
      const { error } = await authClient.changePassword({ currentPassword: String(data.get("currentPassword")), newPassword, revokeOtherSessions: true });
      if (error) return { error };
      form.reset();
      toast.success("Contraseña cambiada. Se ha cerrado la sesión en los demás dispositivos.");
      return null;
    }}>
      <TextField name="currentPassword" label="Contraseña actual" type="password" autoComplete="current-password" required />
      <TextField name="newPassword" label="Contraseña nueva" type="password" autoComplete="new-password" minLength={10} maxLength={128} required hint="Al menos 10 caracteres. Cerrará la sesión en los demás dispositivos." />
    </AuthForm>
  );
}

export function OtherSessionsButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const close = async () => {
    setPending(true);
    const { error } = await authClient.revokeOtherSessions();
    setPending(false);
    if (error) return void toast.error(authMessage(error));
    toast.success("Sesiones cerradas en los demás dispositivos");
    router.refresh();
  };
  return <SubmitButton type="button" variant="outline" size="sm" pending={pending} onClick={close}>Cerrar las demás</SubmitButton>;
}

export function TwoFactorSettings({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [setup, setSetup] = useState<{ qr: string; secret: string; codes: string[] } | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const begin = async (data: FormData) => {
    const { data: result, error } = await authClient.twoFactor.enable({ password: String(data.get("password")) });
    if (error) return { error };
    if (result.method !== "totp") return "No se ha podido preparar la app de autenticación.";
    const { toDataURL } = await import("qrcode");
    setSetup({ qr: await toDataURL(result.totpURI, { margin: 1, width: 200 }), secret: new URL(result.totpURI).searchParams.get("secret") ?? "", codes: result.backupCodes });
    return null;
  };
  const verify = async (data: FormData) => {
    const { error } = await authClient.twoFactor.verifyTotp({ code: String(data.get("code")).replace(/\D/g, "") });
    if (error) return { error };
    setConfirmed(true);
    return null;
  };
  const disable = async (data: FormData) => {
    const { error } = await authClient.twoFactor.disable({ password: String(data.get("password")) });
    if (error) return { error };
    toast.success("Verificación en dos pasos desactivada");
    setOpen(false);
    router.refresh();
    return null;
  };
  const change = (next: boolean) => {
    setOpen(next);
    if (next) return;
    if (confirmed) router.refresh();
    setSetup(null);
    setConfirmed(false);
  };

  return (
    <>
      <p className="mb-4 text-muted-foreground">{enabled ? "Al entrar te pedimos también un código de tu móvil." : "Muy recomendable: aunque alguien descubra tu contraseña, no podrá entrar sin tu móvil."}</p>
      <Dialog open={open} onOpenChange={change}>
        <DialogTrigger asChild><Button variant={enabled ? "outline" : "primary"}>{enabled ? "Desactivar" : "Activar"}</Button></DialogTrigger>
        <DialogContent title={confirmed ? "Guarda tus códigos de recuperación" : `${enabled ? "Desactivar" : "Activar"} la verificación en dos pasos`}>
          {confirmed && setup ? (
            <div className="space-y-4">
              <p className="text-muted-foreground">Si pierdes el móvil, cada código sirve para entrar una vez. No volveremos a mostrarlos.</p>
              <ul className="grid grid-cols-2 gap-2 rounded-lg bg-muted p-4 font-mono">{setup.codes.map((code) => <li key={code}>{code}</li>)}</ul>
              <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => copy(setup.codes.join("\n"))}><Copy aria-hidden />Copiar</Button><Button onClick={() => change(false)}>Ya los he guardado</Button></div>
            </div>
          ) : setup ? (
            <AuthForm key="code" submit="Comprobar y activar" run={verify}>
              <p className="text-muted-foreground">Escanea este código con una app de autenticación (Google Authenticator, Aegis, 1Password…).</p>
              {/* eslint-disable-next-line @next/next/no-img-element -- imagen generada en el navegador */}
              <img src={setup.qr} alt="Código QR para tu app de autenticación" width={200} height={200} className="mx-auto rounded-lg" />
              <p className="break-all text-center text-xs text-muted-foreground">O escribe esta clave: <code data-testid="totp-secret" className="text-foreground">{setup.secret}</code></p>
              <TextField name="code" label="Código de 6 cifras" inputMode="numeric" autoComplete="one-time-code" required autoFocus />
            </AuthForm>
          ) : (
            <AuthForm key="password" submit={enabled ? "Desactivar" : "Continuar"} danger={enabled} run={enabled ? disable : begin}>
              <TextField name="password" label="Confirma tu contraseña" type="password" autoComplete="current-password" required autoFocus />
            </AuthForm>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Lleva a la página segura de Stripe. */
export function BillingButton({ children }: { children: string }) {
  const { run, pending } = useAction(openBilling, { onSuccess: (url) => window.location.assign(String(url)) });
  return <SubmitButton type="button" pending={pending} onClick={() => run({})}>{children}</SubmitButton>;
}

export function TokenForm() {
  const [token, setToken] = useState("");
  const { run, pending, errors } = useAction(createToken, { onSuccess: (value) => setToken(String(value)) });
  if (token) {
    return (
      <div className="space-y-3 rounded-lg bg-muted p-4">
        <p className="font-medium">Copia la clave ahora: no volverá a mostrarse.</p>
        <code data-testid="api-token" className="block break-all text-xs">{token}</code>
        <div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => copy(token)}><Copy aria-hidden />Copiar</Button><Button variant="ghost" size="sm" onClick={() => setToken("")}>Hecho</Button></div>
      </div>
    );
  }
  return (
    <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); run(readForm(e.currentTarget)); }}>
      <FormErrors value={errors}><TextField name="name" label="Nombre de la clave" placeholder="Ej. Mi ordenador" maxLength={40} className="flex-1" /></FormErrors>
      <SubmitButton pending={pending} variant="outline" className="h-11">Crear clave</SubmitButton>
    </form>
  );
}

export function DeleteAccountForm({ hasPassword }: { hasPassword: boolean }) {
  return (
    <>
      <p className="mb-4 text-muted-foreground">Se borrarán para siempre tu cuenta y todos tus datos. Descárgalos antes si quieres conservarlos.</p>
      <Dialog>
        <DialogTrigger asChild><Button variant="outline" className="text-error">Eliminar mi cuenta</Button></DialogTrigger>
        <DialogContent title="¿Eliminar tu cuenta para siempre?" description="Se borrarán tus cuentas, movimientos, facturas y todo lo demás. No se puede deshacer.">
          <AuthForm submit="Eliminar para siempre" danger run={async (data) => {
            if (String(data.get("confirm")).trim().toUpperCase() !== "ELIMINAR") return "Escribe ELIMINAR para confirmar.";
            const { error } = await authClient.deleteUser(hasPassword ? { password: String(data.get("password")) } : {});
            if (error) return { error };
            // Recarga completa a propósito: no debe quedar en memoria ningún dato de la cuenta borrada.
            window.location.replace(window.location.origin);
            return null;
          }}>
            {hasPassword && <TextField name="password" label="Tu contraseña" type="password" autoComplete="current-password" required />}
            <TextField name="confirm" label="Escribe ELIMINAR" autoComplete="off" required />
          </AuthForm>
        </DialogContent>
      </Dialog>
    </>
  );
}
