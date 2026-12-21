import { ForgotForm } from "@/components/forms/auth-forms";
import { mailAvailable } from "@/lib/mail";
import { connection } from "next/server";

export const metadata = { title: "Recuperar el acceso" };

export default async function ForgotPage() {
  await connection();
  if (mailAvailable()) return <ForgotForm />;
  return <div className="text-center"><h1 className="text-xl font-bold">Recuperación no disponible</h1><p className="mt-2 text-muted-foreground">Esta instalación todavía no tiene configurado el envío de correos. Contacta con quien la administra.</p></div>;
}
