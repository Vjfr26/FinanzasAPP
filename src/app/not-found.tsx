import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Página no encontrada" };

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-2xl font-bold">Esta página no existe</h1>
      <p className="text-muted-foreground">Puede que el enlace sea antiguo o que se haya movido.</p>
      <Button asChild className="mt-3"><Link href="/overview">Ir al resumen</Link></Button>
    </main>
  );
}
