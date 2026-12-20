import Link from "next/link";
import type { Plan } from "@/lib/plan";

/** Aviso en todas las pantallas, solo cuando hay algo que hacer con la suscripción. */
export function PlanNotice({ plan }: { plan: Plan }) {
  const message =
    plan.state === "ended" ? "Tu prueba o tu suscripción ha terminado. Puedes ver y descargar tus datos, pero no añadir ni editar."
    : plan.paymentFailed ? "No hemos podido cobrar tu última cuota."
    : plan.state === "trial" && plan.trialDaysLeft <= 5 ? `Te ${plan.trialDaysLeft === 1 ? "queda 1 día" : `quedan ${plan.trialDaysLeft} días`} de prueba gratis.`
    : null;
  if (!message) return null;
  return (
    <p role="status" className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg bg-warning-soft px-4 py-3 text-warning">
      {message} <Link href="/settings#suscripcion" className="font-semibold underline">{plan.paymentFailed ? "Actualizar la tarjeta" : "Ver la suscripción"}</Link>
    </p>
  );
}
