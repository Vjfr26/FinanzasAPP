import { TwoFactorForm } from "@/components/forms/auth-forms";
import { safeNext } from "@/lib/utils";
import type { SearchParams } from "@/server/page";

export const metadata = { title: "Verificación en dos pasos" };

export default async function VerifyPage({ searchParams }: { searchParams: SearchParams }) {
  const { next } = await searchParams;
  return <TwoFactorForm next={safeNext(typeof next === "string" ? next : null)} />;
}
