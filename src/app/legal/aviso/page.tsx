import { connection } from "next/server";
import { ARBITRATION, COMPLAINTS_BOOK, External, LegalPage, OwnerList } from "@/components/app/legal";

export const metadata = { title: "Aviso legal" };

export default async function LegalNoticePage() {
  await connection();
  return (
    <LegalPage language="es" title="Aviso legal" other="/legal/identificacao">
      <h2>Quién presta el servicio</h2>
      <p>FinanzasAPP es un servicio de VicTecnology, nombre comercial de un trabajador independiente establecido en Portugal.</p>
      <OwnerList language="es" />
      <p>Los datos fiscales completos figuran en la factura de cada pago.</p>
      <h2>Reclamaciones</h2>
      <p>Escríbenos primero: casi todo se resuelve así. También puedes usar el <External href={COMPLAINTS_BOOK}>Livro de Reclamações</External> oficial de Portugal. Respondemos en un máximo de 15 días hábiles.</p>
      <h2>Resolución de conflictos</h2>
      <p>Si eres consumidor y el conflicto no supera los 5.000 €, puedes elegir que lo decida un centro de arbitraje de consumo autorizado en Portugal, y tendremos que aceptarlo. El centro de ámbito nacional es el <External href={ARBITRATION}>CNIACC</External>.</p>
    </LegalPage>
  );
}
