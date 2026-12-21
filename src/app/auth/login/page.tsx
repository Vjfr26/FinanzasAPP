import { redirect } from "next/navigation";
import { LoginForm } from "@/components/forms/auth-forms";
import { env } from "@/lib/env";
import { safeNext } from "@/lib/utils";
import { getSession } from "@/server/context";
import type { SearchParams } from "@/server/page";

export const metadata = { title: "Iniciar sesión" };

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const { next, cambiada, error } = await searchParams;
  const target = safeNext(typeof next === "string" ? next : null);
  if (await getSession()) redirect(target);
  return (
    <>
      {cambiada && <p role="status" className="mb-5 rounded-lg bg-success-soft px-3 py-2 text-success">Contraseña cambiada. Ya puedes entrar con la nueva.</p>}
      <LoginForm next={target} google={Boolean(env().GOOGLE_CLIENT_ID && env().GOOGLE_CLIENT_SECRET)} signup={env().ALLOW_SIGNUP} failed={typeof error === "string" ? error : undefined} />
    </>
  );
}
