import { redirect } from "next/navigation";
import { Logo } from "@/components/app/logo";
import { OnboardingForm } from "@/components/forms/onboarding-form";
import { getContext } from "@/server/context";

export const metadata = { title: "Primeros pasos" };

export default async function WelcomePage() {
  const ctx = await getContext();
  if (!ctx) redirect("/auth/login");
  if (ctx.onboarded) redirect("/overview");
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center p-4">
      <div className="mb-8"><Logo /></div>
      <main className="w-full max-w-lg rounded-2xl border bg-card p-6 sm:p-8">
        <h1 className="text-xl font-bold">Vamos a prepararlo todo</h1>
        <p className="mb-6 mt-1 text-muted-foreground">Solo te pedimos lo imprescindible. Nunca te pediremos la contraseña de tu banco, y podrás cambiar todo esto después.</p>
        <OnboardingForm />
      </main>
    </div>
  );
}
