import Link from "next/link";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/forms/auth-forms";
import { env } from "@/lib/env";
import { mailEnabled } from "@/lib/mail";
import { getSession } from "@/server/context";

export const metadata = { title: "Crear cuenta" };

export default async function RegisterPage() {
  if (await getSession()) redirect("/overview");
  if (!env().ALLOW_SIGNUP) {
    return <div className="text-center"><h1 className="text-xl font-bold">El registro está cerrado</h1><p className="mt-2 text-muted-foreground">Ahora mismo no se admiten cuentas nuevas. <Link href="/auth/login" className="text-link hover:underline">Iniciar sesión</Link></p></div>;
  }
  return <RegisterForm google={Boolean(env().GOOGLE_CLIENT_ID && env().GOOGLE_CLIENT_SECRET)} verifyEmail={mailEnabled()} />;
}
