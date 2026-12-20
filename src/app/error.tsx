"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-[70dvh] flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-2xl font-bold">No hemos podido cargar esta página</h1>
      <p className="max-w-md text-muted-foreground">Tus datos están a salvo. Vuelve a intentarlo; si sigue igual, espera unos minutos.</p>
      {error.digest && <p className="text-xs text-muted-foreground">Código: {error.digest}</p>}
      <Button onClick={reset} className="mt-3">Volver a intentarlo</Button>
    </main>
  );
}
