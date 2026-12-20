import Link from "next/link";
import { connection } from "next/server";
import { ARBITRATION, COMPLAINTS_BOOK, External, LegalPage, OwnerList } from "@/components/app/legal";
import { env } from "@/lib/env";
import { legalOwner } from "@/lib/legal";
import { billingEnabled, priceLabel } from "@/server/billing";

export const metadata = { title: "Termos de utilização" };

export default async function TermosPage() {
  await connection();
  const owner = legalOwner();
  const price = await priceLabel("pt");
  const trial = env().TRIAL_DAYS;
  return (
    <LegalPage language="pt" title="Termos de utilização" other="/legal/terminos">
      <h2>Quem presta o serviço</h2>
      <OwnerList language="pt" />
      <h2>O que é e o que não é</h2>
      <p>A FinanzasAPP é uma ferramenta para registar e organizar as suas finanças. Não é um banco nem um serviço de pagamentos, não movimenta o seu dinheiro, não se liga ao seu banco e não presta aconselhamento financeiro, fiscal ou de investimento.</p>
      <h2>A sua conta</h2>
      <ul>
        <li>Deve ser maior de idade e usar um e-mail que seja seu.</li>
        <li>Guarde bem a sua palavra-passe. Recomendamos ativar a verificação em dois passos.</li>
        <li>Não use o serviço para atividades ilegais, nem tente aceder a dados alheios ou impedir o seu funcionamento. Se o fizer, podemos suspender a sua conta e dir-lhe-emos o motivo.</li>
      </ul>
      <h2>Os seus dados</h2>
      <p>O que regista é seu. Só o usamos para lhe prestar o serviço. Pode descarregá-lo ou apagá-lo quando quiser, mesmo que não pague. Mais informação na <Link href="/legal/privacidade" className="text-link underline">política de privacidade</Link>.</p>
      {billingEnabled() && (
        <>
          <h2>Preço e subscrição</h2>
          <p>{trial > 0 && `Pode experimentar o serviço ${trial} dias grátis e sem cartão. No fim do período experimental nada lhe é cobrado, salvo se decidir subscrever. `}{price && `A subscrição custa ${price}, impostos incluídos. `}É cobrada antecipadamente e renova-se automaticamente até a cancelar.</p>
          <p>Se não subscrever, ou quando a subscrição terminar, poderá continuar a ver, descarregar e apagar os seus dados, mas não adicionar nem editar.</p>
          <h2>Como se contrata</h2>
          <p>Em «Configuración» escolhe «Suscribirme», revê o preço na página segura da Stripe, onde pode corrigir os seus dados, e confirma o pagamento. Enviamos-lhe a confirmação do contrato por e-mail. A aplicação está em espanhol; estas condições estão disponíveis em português e em espanhol.</p>
          <h2>Cancelar</h2>
          <p>Pode cancelar quando quiser em «Configuración», sem custos nem fidelização. Mantém o acesso até ao fim do período pago.</p>
          <h2 id="livre-resolucao">Direito de livre resolução em 14 dias</h2>
          <p>Se for consumidor, dispõe de 14 dias a contar da subscrição para resolver livremente o contrato, sem indicar o motivo e sem custos. Use o botão «Desistir del contrato aquí» (resolver o contrato aqui), em «Configuración», ou escreva para {owner.email}. Enviaremos um aviso de receção e devolveremos tudo o que pagou, para o mesmo cartão, no prazo máximo de 14 dias, mesmo que tenha usado o serviço.</p>
          <p>Se preferir, pode enviar este modelo:</p>
          <blockquote className="rounded-lg border bg-card p-4">Para {[owner.name, owner.address, owner.email].filter(Boolean).join(", ")}: pela presente comunico que resolvo o meu contrato de subscrição da FinanzasAPP, celebrado em [data]. Nome: [o seu nome]. E-mail da conta: [o seu e-mail]. Data: [data de hoje].</blockquote>
        </>
      )}
      <h2>Qualidade do serviço</h2>
      <p>Mantemos o serviço atualizado e seguro e respondemos pela sua conformidade com o descrito, nos termos da lei. Pode haver interrupções breves por manutenção ou avaria. Se algo não funcionar como deve, diga-nos: tem direito à reposição da conformidade sem custos e, se não for possível, à redução do preço ou à resolução do contrato.</p>
      <h2>Responsabilidade</h2>
      <p>Os cálculos dependem do que regista e as conversões de moeda usam câmbios indicativos. Confirme os valores com o seu banco antes de tomar decisões importantes. Nada disto exclui a nossa responsabilidade por dolo ou culpa grave, por danos às pessoas, nem os direitos que a lei lhe reconhece enquanto consumidor.</p>
      <h2>Alterações</h2>
      <p>Se alterarmos estes termos ou o preço de forma relevante, avisaremos por e-mail com pelo menos 30 dias de antecedência e poderá cancelar sem custos. Um novo preço nunca se aplica a um período já pago. Se deixarmos de oferecer o serviço, avisaremos com o mesmo prazo para que descarregue os seus dados e devolveremos a parte paga que não tenha usado.</p>
      <h2>Reclamações</h2>
      <p>Escreva para {owner.email}. Pode também usar o <External href={COMPLAINTS_BOOK}>Livro de Reclamações</External> ou, se o litígio não exceder 5.000 €, recorrer a um centro de arbitragem de conflitos de consumo como o <External href={ARBITRATION}>CNIACC</External>.</p>
      <h2>Lei aplicável</h2>
      <p>Aplica-se a lei portuguesa. Se for consumidor e viver noutro país, mantém a proteção das normas imperativas do seu país e pode recorrer aos respetivos tribunais. Em caso de divergência entre a versão portuguesa e a espanhola, prevalece a que lhe for mais favorável.</p>
    </LegalPage>
  );
}
