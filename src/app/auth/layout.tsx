import { Credits } from "@/components/app/credits";
import { LegalLinks } from "@/components/app/legal";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/app/logo";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center p-4">
      <Link href="/" className="mb-8"><Logo /></Link>
      <main className="w-full max-w-md rounded-2xl border bg-card p-6 sm:p-8">{children}</main>
      <LegalLinks className="mt-6 justify-center text-xs text-muted-foreground" />
      <p className="mt-2 text-center text-xs text-muted-foreground"><Credits /></p>
    </div>
  );
}
