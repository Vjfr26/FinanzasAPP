import { connection } from "next/server";
import { DraftNotice, legalOwner } from "@/components/app/legal";
import { env } from "@/lib/env";
import { billingEnabled, priceLabel } from "@/server/billing";

export const metadata = { title: "Términos de uso" };

export default async function TermsPage() {
  await connection();
  const owner = legalOwner();
  const price = await priceLabel();
  return (
    <>
      <DraftNotice />
      <h1>Términos de uso</h1>
      <h2>El servicio</h2>
      <p>FinanzasAPP, de {owner.name}, es una herramienta para organizar tus finanzas. No es un banco, no mueve tu dinero y no ofrece asesoramiento financiero, fiscal ni de inversión.</p>
      <h2>Tu cuenta</h2>
      <ul>
        <li>Debes ser mayor de edad y dar un correo que sea tuyo.</li>
        <li>Eres responsable de guardar bien tu contraseña. Te recomendamos activar la verificación en dos pasos.</li>
        <li>No puedes usar el servicio para actividades ilegales ni intentar acceder a datos de otras personas.</li>
      </ul>
      <h2>Tus datos</h2>
      <p>Lo que registras es tuyo. Puedes descargarlo o borrarlo cuando quieras. Cómo lo tratamos está en la política de privacidad.</p>
      {billingEnabled() && (
        <>
          <h2>Precio y suscripción</h2>
          <p>{env().TRIAL_DAYS > 0 && `Puedes probar el servicio ${env().TRIAL_DAYS} días gratis y sin tarjeta. `}{price && `Después cuesta ${price}. `}La suscripción se renueva sola hasta que la canceles, lo que puedes hacer en cualquier momento desde Configuración: conservarás el acceso hasta el final del periodo pagado.</p>
          <p>Si no te suscribes o la cancelas, podrás seguir viendo y descargando tus datos, pero no añadir ni editar.</p>
          <p>Si eres consumidor en la Unión Europea, tienes 14 días desde la contratación para desistir. Escríbenos a {owner.email}.</p>
        </>
      )}
      <h2>Límites</h2>
      <p>Los cálculos dependen de lo que registras y las conversiones de moneda usan tipos orientativos. Comprueba los importes con tu banco antes de tomar decisiones importantes. Nada de esto limita los derechos que te reconoce la ley como consumidor.</p>
      <h2>Cambios y cancelación</h2>
      <p>Puedes eliminar tu cuenta en cualquier momento desde Configuración. Si cambiamos estos términos de forma importante, te avisaremos con antelación.</p>
      <h2>Contacto</h2>
      <p>{owner.email}</p>
    </>
  );
}
