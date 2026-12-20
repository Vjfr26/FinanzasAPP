"use client";

import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { authClient, authMessage, googleMessage } from "@/lib/auth-client";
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

const Terms = () => (
  <p className="text-xs text-muted-foreground">Al crear una cuenta aceptas los <Link href="/legal/terminos" className={linkClass}>términos</Link> y la <Link href="/legal/privacidad" className={linkClass}>política de privacidad</Link>.</p>
);

const GoogleLogo = () => (
  <svg viewBox="0 0 48 48" aria-hidden>
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z" />
    <path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.2 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.6z" />
    <path fill="#FBBC05" d="M10.5 28.6c-.5-1.5-.8-3-.8-4.6s.3-3.1.8-4.6l-8-6.2C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.2z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z" />
  </svg>
);

/** Va antes del formulario: es el camino más corto. Sirve igual para entrar y para registrarse. */
function GoogleButton({ next, failed }: { next: string; failed?: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(failed ? googleMessage(failed) : "");
  const start = async () => {
    setPending(true);
    setError("");
    try {
      const { error } = await authClient.signIn.social({ provider: "google", callbackURL: next, newUserCallbackURL: "/bienvenida", errorCallbackURL: "/auth/login" });
      if (!error) return; // el navegador ya va camino de Google
      setError(authMessage(error));
    } catch {
      setError("No hay conexión con el servidor. Inténtalo de nuevo.");
    }
    setPending(false);
  };
  return (
    <div className="mb-5 space-y-4">
      <Button variant="outline" className="w-full" disabled={pending} onClick={start}><GoogleLogo />Continuar con Google</Button>
      <ErrorNote>{error}</ErrorNote>
      <Terms />
      <p className="flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">o con tu correo</p>
    </div>
  );
}

export function LoginForm({ next, google, signup, failed }: { next: string; google: boolean; signup: boolean; failed?: string }) {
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
      {google && <GoogleButton next={next} failed={failed} />}
      <form onSubmit={onSubmit} className="space-y-4">
        <TextField name="email" label="Correo electrónico" type="email" autoComplete="email" required autoFocus />
        <TextField name="password" label="Contraseña" type="password" autoComplete="current-password" required hint={<Link href="/auth/forgot-password" className={linkClass}>¿Has olvidado la contraseña?</Link>} />
        <CheckField name="remember" label="Mantener la sesión abierta en este equipo" defaultChecked />
        <ErrorNote>{error}</ErrorNote>
        <SubmitButton pending={pending} className="w-full">Iniciar sesión</SubmitButton>
      </form>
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
      {google && <GoogleButton next="/bienvenida" />}
      <form onSubmit={onSubmit} className="space-y-4">
        <TextField name="name" label="Nombre" autoComplete="name" maxLength={80} required autoFocus />
        <TextField name="email" label="Correo electrónico" type="email" autoComplete="email" required />
        <TextField name="password" label="Contraseña" type="password" autoComplete="new-password" minLength={10} maxLength={128} required hint="Al menos 10 caracteres. Una frase larga es más segura y más fácil de recordar." />
        {!google && <Terms />}
        <ErrorNote>{error}</ErrorNote>
        <SubmitButton pending={pending} className="w-full">Crear cuenta</SubmitButton>
      </form>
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
