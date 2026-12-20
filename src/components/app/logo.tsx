import { ChartNoAxesColumn } from "lucide-react";

export function Logo() {
  return (
    <span className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
      <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-white"><ChartNoAxesColumn className="size-5" aria-hidden /></span>
      FinanzasAPP
    </span>
  );
}
