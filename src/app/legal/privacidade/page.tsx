import { connection } from "next/server";
import { External, LegalPage, OwnerList } from "@/components/app/legal";
import { env } from "@/lib/env";
import { legalOwner } from "@/lib/legal";
import { billingEnabled } from "@/server/billing";

export const metadata = { title: "Política de privacidade" };

export default async function PrivacidadePage() {
  await connection();
  const owner = legalOwner();
  const mail = Boolean(env().SMTP_URL);
  const google = Boolean(env().GOOGLE_CLIENT_ID);
  const billing = billingEnabled();
  return (
    <LegalPage language="pt" title="Política de privacidade" other="/legal/privacidad">
      <h2>Quem é responsável pelos seus dados</h2>
      <OwnerList language="pt" />
      <h2>O que guardamos</h2>
      <ul>
        <li>O seu nome, o seu e-mail e, se a tiver, a sua palavra-passe, cifrada de forma que ninguém a pode ler.</li>
        <li>O que regista: contas, movimentos, faturas e respetivos PDF, dívidas, objetivos e orçamentos.</li>
        <li>De cada sessão: o endereço IP, o navegador e a data, para proteger a sua conta.</li>
        {google && <li>Se entrar com o Google: o seu nome, o seu e-mail e o identificador da sua conta. Não vemos a sua palavra-passe do Google nem acedemos ao seu Gmail, ficheiros ou contactos, e só usamos esses dados para que possa entrar.</li>}
        {billing && <li>Se subscrever: o seu identificador de cliente na Stripe e o estado da subscrição. Os dados do seu cartão são guardados pela Stripe, não por nós.</li>}
      </ul>
      <p>Não pedimos as credenciais do seu banco. Evite escrever nas notas dados desnecessários, como os de saúde. O nome e o e-mail são necessários para criar a conta; o resto é decisão sua.</p>
      <h2>Para quê e com que fundamento</h2>
      <ul>
        <li>Prestar-lhe o serviço{billing && " e gerir a sua subscrição"}: execução do contrato (art. 6.º, n.º 1, al. b) do RGPD).</li>
        {mail && <li>Avisá-lo por e-mail do que vence, só se o ativar: o seu consentimento, que pode retirar em «Configuración» (al. a)).</li>}
        {billing && <li>Guardar as faturas da sua subscrição: obrigação legal (al. c)).</li>}
        <li>Evitar acessos não autorizados e abusos: interesse legítimo em proteger o serviço e quem o usa (al. f)).</li>
      </ul>
      <p>Não vendemos os seus dados, não fazemos publicidade com eles, não os usamos para treinar inteligência artificial e não tomamos decisões automatizadas que o afetem juridicamente.</p>
      <h2>Com quem os partilhamos</h2>
      <p>Só com fornecedores que precisam deles para que isto funcione, com contrato e seguindo as nossas instruções: alojamento e rede{mail && ", e envio de e-mail"}.{billing && " A Stripe processa os pagamentos e recebe o seu nome, o seu e-mail e os dados do pagamento."}{google && " O Google intervém apenas se escolher entrar com a respetiva conta."} Também os entregaríamos se uma autoridade o exigisse por lei. As taxas de câmbio são pedidas ao Banco Central Europeu sem enviar nenhum dado seu.</p>
      <p>Alguns desses fornecedores podem tratar dados fora do Espaço Económico Europeu, sobretudo nos Estados Unidos. Nesse caso exigimos as garantias do RGPD: uma decisão de adequação, como o Quadro de Privacidade de Dados UE-EUA, ou as cláusulas-tipo da Comissão Europeia. Pode pedir-nos uma cópia.</p>
      <h2>Durante quanto tempo</h2>
      <ul>
        <li>A sua conta e o que regista: enquanto tiver a conta. Ao eliminá-la, são apagados de imediato da aplicação, e das cópias de segurança no prazo máximo de 14 dias.</li>
        <li>Os dados de cada sessão: até a terminar ou até expirar, ao fim de 14 dias sem uso.</li>
        {billing && <li>As faturas da sua subscrição: 10 anos, como exige a lei fiscal portuguesa.</li>}
      </ul>
      <h2>Como os protegemos</h2>
      <p>A ligação é cifrada, cada pessoa só pode ver os seus dados, limitamos as tentativas de acesso e pode ativar a verificação em dois passos. Se houvesse uma falha de segurança com risco elevado para si, avisá-lo-íamos sem demora.</p>
      <h2>Os seus direitos</h2>
      <p>Em «Configuración» pode corrigir os seus dados, descarregá-los num formato reutilizável ou apagar a conta. Pode também pedir acesso, retificação, apagamento, limitação, portabilidade ou oposição escrevendo para {owner.email}. É gratuito e respondemos no prazo máximo de um mês.</p>
      <p>Se considerar que não o fizemos bem, pode reclamar junto da autoridade de proteção de dados do seu país. Em Portugal é a <External href="https://www.cnpd.pt">CNPD</External>. Se viver fora da União Europeia, damos-lhe estes mesmos direitos, além dos que a sua lei reconheça.</p>
      <h2>Cookies</h2>
      <p>Só usamos cookies indispensáveis para manter e proteger a sua sessão. Não há cookies de rastreio nem de publicidade, por isso não verá um aviso para as aceitar.</p>
      <h2>Idade e alterações</h2>
      <p>O serviço destina-se a maiores de 18 anos. Se alterarmos esta política de forma relevante, avisaremos por e-mail antes de a aplicar.</p>
    </LegalPage>
  );
}
