import { BillingButton } from "@/components/forms/settings-forms";
import { Badge, Card, CardTitle } from "@/components/ui/card";
import type { Plan } from "@/lib/plan";

function describe(plan: Plan, price: string | null, until: string | null): { badge: [tone: "accent" | "success" | "error" | "warning", text: string]; text: string } {
  if (plan.state === "trial") {
    const left = plan.trialDaysLeft === 1 ? "Te queda 1 día" : `Te quedan ${plan.trialDaysLeft} días`;
    return { badge: ["accent", "Prueba gratis"], text: `${left} de prueba, sin tarjeta.${price ? ` Después, ${price}.` : ""}` };
  }
  if (plan.state === "ended") return { badge: ["error", "Terminada"], text: `Puedes ver y descargar todo, pero no añadir ni editar.${price ? ` Suscríbete por ${price} para seguir.` : ""}` };
  if (plan.paymentFailed) return { badge: ["error", "Pago fallido"], text: "No hemos podido cobrar la última cuota. Actualiza tu tarjeta para no perder el acceso." };
  if (plan.canceling) return { badge: ["warning", "Cancelada"], text: until ? `Podrás usarla hasta el ${until}.` : "Podrás usarla hasta el final del periodo pagado." };
  return { badge: ["success", "Activa"], text: [price && `${price}.`, until && `Se renueva el ${until}.`].filter(Boolean).join(" ") };
}

export function SubscriptionCard({ plan, price, until }: { plan: Plan; price: string | null; until: string | null }) {
  const { badge, text } = describe(plan, price, until);
  return (
    <Card id="suscripcion" className="scroll-mt-20">
      <CardTitle action={<Badge tone={badge[0]}>{badge[1]}</Badge>}>Suscripción</CardTitle>
      <p className="mb-4 text-muted-foreground">{text}</p>
      <BillingButton>{plan.state === "active" ? "Gestionar o cancelar" : "Suscribirme"}</BillingButton>
      <p className="mt-3 text-xs text-muted-foreground">Pagas en la página segura de Stripe: aquí no guardamos tu tarjeta.</p>
    </Card>
  );
}
