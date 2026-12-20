import { connection } from "next/server";
import { DraftNotice, legalOwner } from "@/components/app/legal";
import { env } from "@/lib/env";
import { billingEnabled } from "@/server/billing";

export const metadata = { title: "Política de privacidad" };

export default async function PrivacyPage() {
  await connection();
  const owner = legalOwner();
  return (
    <>
      <DraftNotice />
      <h1>Política de privacidad</h1>
      <h2>Quién responde de tus datos</h2>
      <p>{owner.name}{owner.taxId && `, con identificación fiscal ${owner.taxId}`}{owner.address && `, en ${owner.address}`}. Contacto: {owner.email}.</p>
      <h2>Qué guardamos</h2>
      <ul>
        <li>Tu nombre, tu correo y tu contraseña cifrada de forma irreversible.</li>
        <li>Lo que registras: cuentas, movimientos, facturas y sus PDF, deudas, metas y presupuestos.</li>
        <li>De cada sesión: la dirección IP, el navegador y la fecha, para proteger tu cuenta.</li>
      </ul>
      <p>No pedimos ni guardamos las claves de tu banco.</p>
      <h2>Para qué y con qué base legal</h2>
      <ul>
        <li>Prestarte el servicio: ejecución del contrato (art. 6.1.b RGPD).</li>
        {env().SMTP_URL && <li>Avisarte por correo de lo que vence, solo si lo activas: tu consentimiento, que puedes retirar en Configuración (art. 6.1.a RGPD).</li>}
        {billingEnabled() && <li>Guardar las facturas de tu suscripción: obligación legal (art. 6.1.c RGPD).</li>}
        <li>Evitar accesos no autorizados y abusos: interés legítimo (art. 6.1.f RGPD).</li>
      </ul>
      <p>No vendemos tus datos, no hacemos publicidad con ellos y no tomamos decisiones automatizadas que te afecten legalmente.</p>
      <h2>Con quién los compartimos</h2>
      <p>Solo con los proveedores necesarios para funcionar: alojamiento{env().SMTP_URL && ", envío de correo"}{billingEnabled() && ", cobros (Stripe, que recibe tu nombre, tu correo y los datos del pago; aquí no guardamos tu tarjeta)"}{env().GOOGLE_CLIENT_ID && " y, si eliges entrar con Google, Google"}. Los tipos de cambio se piden al Banco Central Europeo sin enviar ningún dato tuyo.</p>
      <h2>Cuánto tiempo</h2>
      <p>Mientras tengas la cuenta. Al eliminarla, tus datos se borran al momento de la aplicación y desaparecen de las copias de seguridad cuando estas caducan.</p>
      <h2>Tus derechos</h2>
      <p>Desde Configuración puedes corregir tus datos, descargarlos o borrar tu cuenta. También puedes pedir el acceso, la limitación o la oposición escribiendo a {owner.email}, y reclamar ante la autoridad de protección de datos de tu país (en Portugal, la CNPD; en España, la AEPD).</p>
      <h2>Cookies</h2>
      <p>Solo usamos cookies imprescindibles para mantener tu sesión. No hay cookies de seguimiento, por eso no verás un aviso para aceptarlas.</p>
    </>
  );
}
