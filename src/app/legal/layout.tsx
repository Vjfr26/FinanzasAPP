import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/app/logo";

/** Se leen desde cualquier página, pero los buscadores no muestran el NIF ni la dirección del responsable. */
export const metadata: Metadata = { robots: { index: false, noarchive: true } };

export default function LegalLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link href="/"><Logo /></Link>
      <main className="mt-10 space-y-4 text-base leading-relaxed [&_h1]:text-3xl [&_h1]:font-bold [&_h2]:pt-4 [&_h2]:text-lg [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">{children}</main>
    </div>
  );
}
