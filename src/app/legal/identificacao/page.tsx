import { connection } from "next/server";
import { ARBITRATION, COMPLAINTS_BOOK, External, LegalPage, OwnerList } from "@/components/app/legal";

export const metadata = { title: "Identificação e reclamações" };

export default async function IdentificationPage() {
  await connection();
  return (
    <LegalPage language="pt" title="Identificação e reclamações" other="/legal/aviso">
      <h2>Quem presta o serviço</h2>
      <p>A FinanzasAPP é um serviço da VicTecnology, nome comercial de um trabalhador independente estabelecido em Portugal.</p>
      <OwnerList language="pt" />
      <p>Os dados fiscais completos constam da fatura de cada pagamento.</p>
      <h2>Reclamações</h2>
      <p>Escreva-nos primeiro: quase tudo se resolve assim. Pode também usar o <External href={COMPLAINTS_BOOK}>Livro de Reclamações</External> eletrónico. Respondemos no prazo máximo de 15 dias úteis.</p>
      <h2>Resolução de litígios</h2>
      <p>Se for consumidor e o litígio não exceder 5.000 €, pode optar por submetê-lo a um centro de arbitragem de conflitos de consumo autorizado, e ficamos obrigados a aceitar. O centro de âmbito nacional é o <External href={ARBITRATION}>CNIACC</External>.</p>
    </LegalPage>
  );
}
