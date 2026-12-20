import { connection } from "next/server";
import { External, LegalPage, OwnerList } from "@/components/app/legal";
import { env } from "@/lib/env";
import { legalOwner } from "@/lib/legal";
import { billingEnabled } from "@/server/billing";

export const metadata = { title: "Política de privacidad" };

export default async function PrivacyPage() {
  await connection();
  const owner = legalOwner();
  const mail = Boolean(env().SMTP_URL);
  const google = Boolean(env().GOOGLE_CLIENT_ID);
  const billing = billingEnabled();
  return (
    <LegalPage language="es" title="Política de privacidad" other="/legal/privacidade">
      <h2>Quién responde de tus datos</h2>
      <OwnerList language="es" />
      <h2>Qué guardamos</h2>
      <ul>
        <li>Tu nombre, tu correo y, si la tienes, tu contraseña, cifrada de forma que nadie puede leerla.</li>
        <li>Lo que registras: cuentas, movimientos, facturas y sus PDF, deudas, metas y presupuestos.</li>
        <li>De cada sesión: la dirección IP, el navegador y la fecha, para proteger tu cuenta.</li>
        {google && <li>Si entras con Google: tu nombre, tu correo y el identificador de tu cuenta. No vemos tu contraseña de Google ni accedemos a tu Gmail, tus archivos o tus contactos, y solo usamos esos datos para que entres.</li>}
        {billing && <li>Si te suscribes: tu identificador de cliente en Stripe y el estado de la suscripción. Los datos de tu tarjeta los guarda Stripe, no nosotros.</li>}
      </ul>
      <p>No pedimos las claves de tu banco. Evita escribir en las notas datos que no hagan falta, como los de salud. El nombre y el correo son necesarios para crear la cuenta; lo demás lo decides tú.</p>
      <h2>Para qué y con qué base legal</h2>
      <ul>
        <li>Darte el servicio{billing && " y gestionar tu suscripción"}: ejecución del contrato (art. 6.1.b del RGPD).</li>
        {mail && <li>Avisarte por correo de lo que vence, solo si lo activas: tu consentimiento, que puedes retirar en Configuración (art. 6.1.a).</li>}
        {billing && <li>Guardar las facturas de tu suscripción: obligación legal (art. 6.1.c).</li>}
        <li>Evitar accesos no autorizados y abusos: interés legítimo en proteger el servicio y a quienes lo usan (art. 6.1.f).</li>
      </ul>
      <p>No vendemos tus datos, no hacemos publicidad con ellos, no los usamos para entrenar inteligencia artificial y no tomamos decisiones automatizadas que te afecten legalmente.</p>
      <h2>Con quién los compartimos</h2>
      <p>Solo con proveedores que los necesitan para que esto funcione, con contrato y siguiendo nuestras instrucciones: alojamiento y red{mail && ", y envío de correo"}.{billing && " Stripe procesa los pagos y recibe tu nombre, tu correo y los datos del pago."}{google && " Google interviene solo si eliges entrar con su cuenta."} También los entregaríamos si una autoridad lo exigiera por ley. Los tipos de cambio se piden al Banco Central Europeo sin enviar ningún dato tuyo.</p>
      <p>Algunos de esos proveedores pueden tratar datos fuera del Espacio Económico Europeo, sobre todo en Estados Unidos. En ese caso exigimos las garantías del RGPD: una decisión de adecuación, como el Marco de Privacidad de Datos UE-EE. UU., o las cláusulas tipo de la Comisión Europea. Puedes pedirnos una copia.</p>
      <h2>Cuánto tiempo</h2>
      <ul>
        <li>Tu cuenta y lo que registras: mientras tengas la cuenta. Al eliminarla se borran al momento de la aplicación, y de las copias de seguridad en un máximo de 14 días.</li>
        <li>Los datos de cada sesión: hasta que la cierras o caduca, a los 14 días sin uso.</li>
        {billing && <li>Las facturas de tu suscripción: 10 años, como exige la ley fiscal portuguesa.</li>}
      </ul>
      <h2>Cómo los protegemos</h2>
      <p>La conexión va cifrada, cada persona solo puede ver sus datos, limitamos los intentos de acceso y puedes activar la verificación en dos pasos. Si hubiera un fallo de seguridad con riesgo alto para ti, te avisaríamos sin demora.</p>
      <h2>Tus derechos</h2>
      <p>Desde Configuración puedes corregir tus datos, descargarlos en un formato reutilizable o borrar tu cuenta. También puedes pedir acceso, rectificación, supresión, limitación, portabilidad u oposición escribiendo a {owner.email}. Es gratis y respondemos en un mes como máximo.</p>
      <p>Si crees que no lo hemos hecho bien, puedes reclamar ante la autoridad de protección de datos de tu país. En Portugal es la <External href="https://www.cnpd.pt">CNPD</External>. Si vives fuera de la Unión Europea te damos estos mismos derechos, además de los que reconozca tu ley.</p>
      <h2>Cookies</h2>
      <p>Solo usamos cookies imprescindibles para mantener tu sesión y protegerla. No hay cookies de seguimiento ni de publicidad, por eso no verás un aviso para aceptarlas.</p>
      <h2>Edad y cambios</h2>
      <p>El servicio es para mayores de 18 años. Si cambiamos esta política de forma importante, te avisaremos por correo antes de aplicarla.</p>
    </LegalPage>
  );
}
