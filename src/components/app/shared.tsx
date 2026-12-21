import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Currency } from "@/db/schema";
import { formatMoney } from "@/lib/finance/money";
import { cn } from "@/lib/utils";

export function PageHeader({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action }: { icon: LucideIcon; title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed bg-card px-6 py-12 text-center">
      <span className="mb-4 flex size-12 items-center justify-center rounded-full bg-accent text-link"><Icon className="size-6" aria-hidden /></span>
      <h2 className="font-semibold">{title}</h2>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{children}</p>
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export function Money({ cents, currency, sign, className }: { cents: number; currency: Currency; sign?: boolean; className?: string }) {
  return <span className={cn("whitespace-nowrap tabular", className)}>{formatMoney(cents, currency, { sign })}</span>;
}

export function Stat({ label, children, note }: { label: string; children: ReactNode; note?: ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl border bg-card p-4 sm:p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 truncate text-lg sm:text-2xl font-bold tracking-tight">{children}</p>
      {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}

/** Pestañas que son enlaces: se pueden compartir, abrir en otra pestaña y funcionan sin JavaScript. */
export function LinkTabs({ label, items }: { label: string; items: { label: string; href: string; active: boolean }[] }) {
  return (
    <nav aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-lg bg-muted p-1">
      {items.map((item) => (
        <Link key={item.href} href={item.href} scroll={false} aria-current={item.active ? "page" : undefined}
          className={cn("whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium", item.active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function scopeTabs(path: string, params: Record<string, string | undefined>, active: "PERSONAL" | "BUSINESS" | null) {
  const href = (ambito?: string) => {
    const query = new URLSearchParams(Object.entries({ ...params, ambito }).filter((entry): entry is [string, string] => Boolean(entry[1])));
    return query.size ? `${path}?${query}` : path;
  };
  return [
    { label: "Todo", href: href(), active: active === null },
    { label: "Personal", href: href("personal"), active: active === "PERSONAL" },
    { label: "Negocio", href: href("negocio"), active: active === "BUSINESS" },
  ];
}
export const readScope = (value: unknown) => (value === "personal" ? "PERSONAL" : value === "negocio" ? "BUSINESS" : null);
