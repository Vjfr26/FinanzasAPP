import Link from "next/link";
import { connection } from "next/server";
import { ARBITRATION, COMPLAINTS_BOOK, External, LegalPage, OwnerList } from "@/components/app/legal";
import { env } from "@/lib/env";
import { legalOwner } from "@/lib/legal";
import { billingEnabled, priceLabel } from "@/server/billing";

export const metadata = { title: "Términos de uso" };

export default async function TermsPage() {
  await connection();
  const owner = legalOwner();
  const price = await priceLabel();
  const trial = env().TRIAL_DAYS;
  return (
    <LegalPage language="es" title="Términos de uso" other="/legal/termos">
      <h2>Quién presta el servicio</h2>
      <OwnerList language="es" />
      <h2>Qué es y qué no es</h2>
      <p>FinanzasAPP es una herramienta para apuntar y organizar tus finanzas. No es un banco ni un servicio de pagos, no mueve tu dinero, no se conecta a tu banco y no da asesoramiento financiero, fiscal ni de inversión.</p>
      <h2>Tu cuenta</h2>
      <ul>
        <li>Debes ser mayor de edad y usar un correo que sea tuyo.</li>
        <li>Guarda bien tu contraseña. Te recomendamos activar la verificación en dos pasos.</li>
        <li>No uses el servicio para actividades ilegales, ni intentes entrar en datos ajenos o impedir que funcione. Si lo haces, podemos suspender tu cuenta y te diremos el motivo.</li>
      </ul>
      <h2>Tus datos</h2>
      <p>Lo que registras es tuyo. Solo lo usamos para darte el servicio. Puedes descargarlo o borrarlo cuando quieras, también si no pagas. Más detalles en la <Link href="/legal/privacidad" className="text-link underline">política de privacidad</Link>.</p>
      {billingEnabled() && (
        <>
          <h2>Precio y suscripción</h2>
          <p>{trial > 0 && `Puedes probar el servicio ${trial} días gratis y sin tarjeta. Al terminar la prueba no se te cobra nada, salvo que decidas suscribirte. `}{price && `La suscripción cuesta ${price}, impuestos incluidos. `}Se cobra por adelantado y se renueva sola hasta que la canceles.</p>
          <p>Si no te suscribes, o cuando termine tu suscripción, podrás seguir viendo, descargando y borrando tus datos, pero no añadir ni editar.</p>
          <h2>Cómo se contrata</h2>
          <p>En Configuración eliges «Suscribirme», revisas el precio en la página segura de Stripe, donde puedes corregir tus datos, y confirmas el pago. Te enviamos la confirmación del contrato por correo. Puedes contratar en español y consultar estas condiciones en español y en portugués.</p>
          <h2>Cancelar</h2>
          <p>Puedes cancelar cuando quieras desde Configuración, sin coste ni permanencia. Conservas el acceso hasta el final del periodo pagado.</p>
          <h2 id="desistimiento">Derecho a desistir en 14 días</h2>
          <p>Si eres consumidor, tienes 14 días desde que te suscribes para desistir sin dar motivos y sin coste. Usa el botón «Desistir del contrato aquí», en Configuración, o escribe a {owner.email}. Te enviaremos un acuse de recibo y te devolveremos todo lo pagado, a la misma tarjeta, en un máximo de 14 días, aunque hayas usado el servicio.</p>
          <p>Si lo prefieres, puedes enviar este modelo:</p>
          <blockquote className="rounded-lg border bg-card p-4">A la atención de {[owner.name, owner.address, owner.email].filter(Boolean).join(", ")}: comunico que desisto de mi contrato de suscripción a FinanzasAPP, contratado el [fecha]. Nombre: [tu nombre]. Correo de la cuenta: [tu correo]. Fecha: [fecha de hoy].</blockquote>
        </>
      )}
      <h2>Calidad del servicio</h2>
      <p>Mantenemos el servicio actualizado y seguro, y respondemos de que funcione como se describe, según la ley. Puede haber pausas breves por mantenimiento o averías. Si algo no funciona como debe, dínoslo: tienes derecho a que lo corrijamos sin coste y, si no es posible, a una rebaja del precio o a resolver el contrato.</p>
      <h2>Responsabilidad</h2>
      <p>Los cálculos dependen de lo que registras y las conversiones de moneda usan tipos orientativos. Comprueba los importes con tu banco antes de tomar decisiones importantes. Nada de esto excluye nuestra responsabilidad por dolo o culpa grave, por daños a las personas, ni los derechos que la ley te da como consumidor.</p>
      <h2>Cambios</h2>
      <p>Si cambiamos estos términos o el precio de forma importante, te avisaremos por correo al menos 30 días antes y podrás cancelar sin coste. Un precio nuevo nunca se aplica a un periodo ya pagado. Si dejáramos de ofrecer el servicio, te avisaremos con el mismo plazo para que descargues tus datos y te devolveremos la parte pagada que no hayas usado.</p>
      <h2>Reclamaciones</h2>
      <p>Escribe a {owner.email}. También puedes usar el <External href={COMPLAINTS_BOOK}>Livro de Reclamações</External> o, si el conflicto no supera los 5.000 €, acudir a un centro de arbitraje de consumo como el <External href={ARBITRATION}>CNIACC</External>.</p>
      <h2>Ley aplicable</h2>
      <p>Se aplica la ley portuguesa. Si eres consumidor y vives en otro país, conservas la protección que te dan las normas obligatorias de tu país y puedes reclamar ante sus tribunales. Si hubiera diferencias entre la versión española y la portuguesa, vale la más favorable para ti.</p>
    </LegalPage>
  );
}
