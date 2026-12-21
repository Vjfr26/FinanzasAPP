import Link from "next/link";
import { ResetForm } from "@/components/forms/auth-forms";
import { Button } from "@/components/ui/button";
import type { SearchParams } from "@/server/page";

export const metadata = { title: "Contraseña nueva", referrer: "no-referrer" as const };

export default async function ResetPage({ searchParams }: { searchParams: SearchParams }) {
  const { token } = await searchParams;
  if (typeof token === "string" && token) return <ResetForm token={token} />;
  return (
    <div className="text-center">
      <h1 className="text-xl font-bold">El enlace ha caducado</h1>
      <p className="mt-2 text-muted-foreground">Por seguridad solo sirve una vez y durante 1 hora.</p>
      <Button asChild className="mt-6"><Link href="/auth/forgot-password">Pedir otro enlace</Link></Button>
    </div>
  );
}
