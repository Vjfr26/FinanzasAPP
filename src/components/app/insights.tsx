import { ChevronRight, CircleCheck, Info, OctagonAlert, TriangleAlert } from "lucide-react";
import Link from "next/link";
import type { Insight } from "@/lib/finance/insights";
import { cn } from "@/lib/utils";

const STYLE = {
  good: { icon: CircleCheck, className: "bg-success-soft text-success" },
  info: { icon: Info, className: "bg-accent text-link" },
  warning: { icon: TriangleAlert, className: "bg-warning-soft text-warning" },
  danger: { icon: OctagonAlert, className: "bg-error-soft text-error" },
};

export function InsightList({ items }: { items: Insight[] }) {
  if (items.length === 0) return <p className="text-muted-foreground">Nada que destacar ahora mismo. Aquí verás avisos sobre vencimientos, presupuestos y gastos fuera de lo normal.</p>;
  return (
    <ul className="space-y-2">
      {items.map((item) => {
        const { icon: Icon, className } = STYLE[item.tone];
        return (
          <li key={item.title}>
            <Link href={item.href} className="flex items-center gap-3 rounded-lg p-2 hover:bg-muted">
              <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", className)}><Icon className="size-4.5" aria-hidden /></span>
              <span className="min-w-0 flex-1"><span className="block font-medium">{item.title}</span><span className="block text-xs text-muted-foreground">{item.detail}</span></span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
