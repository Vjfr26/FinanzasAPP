import Link from "next/link";
import type { ReactNode } from "react";
import { legalOwner } from "@/lib/legal";
import type { Language } from "@/lib/plan";

/** Fecha de la última revisión de los textos. Cámbiala al modificarlos. */
export const LEGAL_UPDATED = "2026-12-20";
export const COMPLAINTS_BOOK = "https://www.livroreclamacoes.pt/Inicio/";
export const ARBITRATION = "https://www.cniacc.pt";

const TEXT = {
  es: { draft: "Borrador: faltan los datos del responsable (variables LEGAL_*). Complétalos antes de ofrecer el servicio al público.", updated: "Última actualización", other: "Ler em português" },
  pt: { draft: "Rascunho: faltam os dados do responsável (variáveis LEGAL_*). Complete-os antes de oferecer o serviço ao público.", updated: "Última atualização", other: "Leer en español" },
};

/** Marco común: idioma, aviso de borrador, título y enlace a la otra versión. */
export function LegalPage({ language, title, other, children }: { language: Language; title: string; other: string; children: ReactNode }) {
  const text = TEXT[language];
  const date = new Intl.DateTimeFormat(language === "pt" ? "pt-PT" : "es-ES", { dateStyle: "long", timeZone: "UTC" }).format(new Date(LEGAL_UPDATED));
  return (
    <div lang={language} className="space-y-4">
      {!legalOwner().complete && <p role="note" className="rounded-lg bg-warning-soft px-4 py-3 text-sm text-warning">{text.draft}</p>}
      <h1>{title}</h1>
      <p className="text-sm text-muted-foreground">{text.updated}: {date}. <Link href={other} hrefLang={language === "pt" ? "es" : "pt"} lang={language === "pt" ? "es" : "pt"} className="text-link underline">{text.other}</Link></p>
      {children}
    </div>
  );
}

export const External = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} target="_blank" rel="noopener noreferrer" className="text-link underline">{children}</a>;

export function OwnerList({ language }: { language: Language }) {
  const owner = legalOwner();
  const names = language === "pt" ? ["Prestador", "NIF", "Morada", "E-mail", "Telefone"] : ["Prestador", "NIF", "Dirección", "Correo", "Teléfono"];
  const rows = [owner.name, owner.taxId, owner.address, owner.email, owner.phone].map((value, i) => [names[i], value]).filter(([, value]) => value);
  return <ul>{rows.map(([name, value]) => <li key={name}>{name}: {value}</li>)}</ul>;
}

/** Enlaces legales. La ley portuguesa pide que el Livro de Reclamações esté en un lugar visible y destacado. */
export const LegalLinks = ({ className = "" }: { className?: string }) => (
  <nav aria-label="Información legal" className={`flex flex-wrap gap-x-4 gap-y-2 ${className}`}>
    <Link href="/legal/aviso" className="hover:underline">Aviso legal</Link>
    <Link href="/legal/privacidad" className="hover:underline">Privacidad</Link>
    <Link href="/legal/terminos" className="hover:underline">Términos</Link>
    <a href={COMPLAINTS_BOOK} target="_blank" rel="noopener noreferrer" lang="pt" className="font-semibold text-foreground underline">Livro de Reclamações</a>
  </nav>
);
