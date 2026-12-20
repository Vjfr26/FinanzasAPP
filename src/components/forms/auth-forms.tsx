"use client";

import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { authClient, authMessage } from "@/lib/auth-client";
import { CheckField, TextField } from "./fields";
import { SubmitButton } from "./form-dialog";

type Failure = { code?: string; status?: number } | null;

function useSubmit(run: (data: FormData) => Promise<{ error: Failure } | string | void>) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const result = await run(new FormData(event.currentTarget));
      if (typeof result === "string") setError(result);
      else if (result?.error) setError(authMessage(result.error));
    } catch {
      setError("No hay conexión con el servidor. Inténtalo de nuevo.");
    }
    setPending(false);
  };
  return { pending, error, onSubmit };
}

const Title = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="mb-6 text-center"><h1 className="text-xl font-bold">{title}</h1><p className="mt-1 text-muted-foreground">{children}</p></div>
);
const ErrorNote = ({ children }: { children: string }) => (children ? <p role="alert" className="rounded-lg bg-error-soft px-3 py-2 text-error">{children}</p> : null);
const linkClass = "font-medium text-link hover:underline";

function Done({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="text-center">
      <span className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-accent text-link"><MailCheck aria-hidden /></span>
      <h1 className="text-xl font-bold">{title}</h1>
      <p className="mt-2 text-muted-foreground">{children}</p>
      <Button asChild variant="outline" className="mt-6"><Link href="/auth/login">Volver al inicio de sesión</Link></Button>
    </div>
  );
}

function GoogleButton({ next }: { next: string }) {
  const [error, setError] = useState("");
  const start = async () => {
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: next });
    if (error) setError(authMessage(error));
  };
  return (
    <div className="mt-4 space-y-3">
      <p className="text-center text-xs text-muted-foreground">o</p>
      <Button variant="outline" className="w-full" onClick={start}>Continuar con Google</Button>
      <ErrorNote>{error}</ErrorNote>
    </div>
  );
}

export function LoginForm({ next, google, signup }: { next: string; google: boolean; signup: boolean }) {
  const router = useRouter();
  const { pending, error, onSubmit } = useSubmit(async (data) => {
    const { data: result, error } = await authClient.signIn.email({
      email: String(data.get("email")), password: String(data.get("password")), rememberMe: data.get("remember") === "on",
    });
    if (error) return { error };
    if (result && "twoFactorRedirect" in result && result.twoFactorRedirect) router.push(`/auth/verificar?next=${encodeURIComponent(next)}`);
    else {
      router.push(next);
      router.refresh();
    }
  });
  return (
    <>
      <Title title="Te damos la bienvenida">Entra para ver tus finanzas.</Title>
      <form onSubmit={onSubmit} className="space-y-4">
        <TextField name="email" label="Correo electrónico" type="email" autoComplete="email" required autoFocus />
        <TextField name="password" label="Contraseña" type="password" autoComplete="current-password" required hint={<Link href="/auth/forgot-password" className={linkClass}>¿Has olvidado la contraseña?</Link>} />
        <CheckField name="remember" label="Mantener la sesión abierta en este equipo" defaultChecked />
        <ErrorNote>{error}</ErrorNote>
        <SubmitButton pending={pending} className="w-full">Iniciar sesión</SubmitButton>
      </form>
      {google && <GoogleButton next={next} />}
      {signup && <p className="mt-6 text-center text-muted-foreground">¿No tienes cuenta? <Link href="/auth/register" className={linkClass}>Crear una cuenta</Link></p>}
    </>
  );
}

export function RegisterForm({ google, verifyEmail }: { google: boolean; verifyEmail: boolean }) {
  const router = useRouter();
  const [sentTo, setSentTo] = useState("");
  const { pending, error, onSubmit } = useSubmit(async (data) => {
    const email = String(data.get("email"));
    const password = String(data.get("password"));
    if (password.length < 10) return "La contraseña debe tener al menos 10 caracteres.";
    const { error } = await authClient.signUp.email({ name: String(data.get("name")).trim(), email, password, callbackURL: "/bienvenida" });
    if (error) return { error };
    if (verifyEmail) setSentTo(email);
    else {
      router.push("/bienvenida");
      router.refresh();
    }
  });
  if (sentTo) return <Done title="Revisa tu correo">Hemos enviado un enlace a {sentTo}. Ábrelo para activar tu cuenta. Si no llega en unos minutos, mira en la carpeta de spam.</Done>;
  return (
    <>
      <Title title="Crea tu cuenta">En un minuto tendrás tus cuentas a la vista.</Title>
      <form onSubmit={onSubmit} className="space-y-4">
        <TextField name="name" label="Nombre" autoComplete="name" maxLength={80} required autoFocus />
        <TextField name="email" label="Correo electrónico" type="email" autoComplete="email" required />
        <TextField name="password" label="Contraseña" type="password" autoComplete="new-password" minLength={10} maxLength={128} required hint="Al menos 10 caracteres. Una frase larga es más segura y más fácil de recordar." />
        <p className="text-xs text-muted-foreground">Al crear la cuenta aceptas los <Link href="/legal/terminos" className={linkClass}>términos</Link> y la <Link href="/legal/privacidad" className={linkClass}>política de privacidad</Link>.</p>
        <ErrorNote>{error}</ErrorNote>
        <SubmitButton pending={pending} className="w-full">Crear cuenta</SubmitButton>
      </form>
      {google && <GoogleButton next="/bienvenida" />}
      <p className="mt-6 text-center text-muted-foreground">¿Ya tienes cuenta? <Link href="/auth/login" className={linkClass}>Iniciar sesión</Link></p>
    </>
  );
}

export function ForgotForm() {
  const [sent, setSent] = useState(false);
  const { pending, error, onSubmit } = useSubmit(async (data) => {
    const { error } = await authClient.requestPasswordReset({ email: String(data.get("email")), redirectTo: "/auth/reset-password" });
    if (error) return { error };
    setSent(true);
  });
  if (sent) return <Done title="Revisa tu correo">Si existe una cuenta con esa dirección, recibirás un enlace para elegir una contraseña nueva. Caduca en 1 hora.</Done>;
  return (
    <>
      <Title title="Recuperar el acceso">Te enviaremos un enlace para elegir otra contraseña.</Title>
      <form onSubmit={onSubmit} className="space-y-4">
        <TextField name="email" label="Correo electrónico" type="email" autoComplete="email" required autoFocus />
        <ErrorNote>{error}</ErrorNote>
        <SubmitButton pending={pending} className="w-full">Enviar enlace</SubmitButton>
      </form>
      <p className="mt-6 text-center"><Link href="/auth/login" className={linkClass}>Volver al inicio de sesión</Link></p>
    </>
  );
}

export function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const { pending, error, onSubmit } = useSubmit(async (data) => {
    const newPassword = String(data.get("password"));
    if (newPassword.length < 10) return "La contraseña debe tener al menos 10 caracteres.";
    const { error } = await authClient.resetPassword({ newPassword, token });
    if (error) return { error };
    router.push("/auth/login?cambiada=1");
  });
  return (
    <>
      <Title title="Elige una contraseña nueva">Cerraremos la sesión en todos tus dispositivos.</Title>
      <form onSubmit={onSubmit} className="space-y-4">
        <TextField name="password" label="Contraseña nueva" type="password" autoComplete="new-password" minLength={10} maxLength={128} required autoFocus hint="Al menos 10 caracteres." />
        <ErrorNote>{error}</ErrorNote>
        <SubmitButton pending={pending} className="w-full">Guardar contraseña</SubmitButton>
      </form>
    </>
  );
}

export function TwoFactorForm({ next }: { next: string }) {
  const router = useRouter();
  const [backup, setBackup] = useState(false);
  const { pending, error, onSubmit } = useSubmit(async (data) => {
    const code = String(data.get("code")).replace(backup ? /\s/g : /\D/g, "");
    const options = { code, trustDevice: data.get("trust") === "on" };
    const { error } = backup ? await authClient.twoFactor.verifyBackupCode(options) : await authClient.twoFactor.verifyTotp(options);
    if (error) return { error };
    router.push(next);
    router.refresh();
  });
  return (
    <>
      <Title title="Verificación en dos pasos">{backup ? "Escribe uno de tus códigos de recuperación." : "Escribe el código de 6 cifras de tu app de autenticación."}</Title>
      <form onSubmit={onSubmit} className="space-y-4">
        <TextField key={String(backup)} name="code" label={backup ? "Código de recuperación" : "Código"} inputMode={backup ? "text" : "numeric"} autoComplete="one-time-code" required autoFocus />
        <CheckField name="trust" label="No volver a pedirlo en este equipo durante 30 días" />
        <ErrorNote>{error}</ErrorNote>
        <SubmitButton pending={pending} className="w-full">Verificar</SubmitButton>
      </form>
      <button type="button" onClick={() => setBackup(!backup)} className={`mt-6 w-full text-center ${linkClass}`}>{backup ? "Usar la app de autenticación" : "No tengo acceso a la app"}</button>
    </>
  );
}
