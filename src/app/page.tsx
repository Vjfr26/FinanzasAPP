import { ArrowRight, BellRing, FileUp, Goal, Lock, Repeat, Wallet } from "lucide-react";
import Link from "next/link";
import { Credits } from "@/components/app/credits";
import { Logo } from "@/components/app/logo";
import { Button } from "@/components/ui/button";
import { env } from "@/lib/env";
import { billingEnabled, priceLabel } from "@/server/billing";
import { getSession } from "@/server/context";

const FEATURES = [
  { icon: Wallet, title: "Todo tu dinero en un sitio", text: "Bancos, efectivo, tarjetas, inversiones y deudas, en varias monedas y con un total claro." },
  { icon: FileUp, title: "Importa tu extracto", text: "Sube el CSV de tu banco y revísalo antes de guardar. Si lo subes dos veces, no se duplica." },
  { icon: Repeat, title: "Pagos que se apuntan solos", text: "Alquiler, nómina y suscripciones aparecen cuando toca, y sabes cuánto suman al año." },
  { icon: BellRing, title: "Avisos útiles", text: "Facturas vencidas, presupuestos a punto de agotarse y gastos fuera de lo normal." },
  { icon: Goal, title: "Metas que se cumplen", text: "Pon un objetivo y una fecha: te decimos cuánto apartar cada mes." },
  { icon: Lock, title: "Privado por diseño", text: "No pedimos la contraseña de tu banco. Descarga o borra tus datos cuando quieras." },
];

export default async function HomePage() {
  const [session, price] = await Promise.all([getSession(), priceLabel()]);
  const trial = env().TRIAL_DAYS;
  const start = session ? { href: "/overview", label: "Ir a mi resumen" } : env().ALLOW_SIGNUP ? { href: "/auth/register", label: "Crear mi cuenta" } : { href: "/auth/login", label: "Iniciar sesión" };
  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 sm:px-6">
      <header className="flex h-20 items-center justify-between"><Logo />{!session && <Button asChild variant="ghost"><Link href="/auth/login">Iniciar sesión</Link></Button>}</header>
      <main className="flex-1">
        <section className="py-16 text-center sm:py-24">
          <h1 className="mx-auto max-w-3xl text-balance text-4xl font-bold tracking-tight sm:text-6xl">Sabe siempre cuánto tienes y en qué se va</h1>
          <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg text-muted-foreground">Tus cuentas, gastos, facturas, deudas y metas, sin hojas de cálculo. Para tu vida personal y para tu negocio.</p>
          <Button asChild className="mt-8 h-12 px-6 text-base"><Link href={start.href}>{start.label}<ArrowRight aria-hidden /></Link></Button>
          {!session && billingEnabled() && price && <p className="mt-4 text-muted-foreground">{trial > 0 ? `${trial} días gratis, sin tarjeta. Después, ${price}.` : `${price}.`} Cancela cuando quieras.</p>}
        </section>
        <section aria-label="Qué puedes hacer" className="grid gap-4 pb-20 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-xl border bg-card p-6"><span className="mb-4 flex size-10 items-center justify-center rounded-lg bg-accent text-link"><Icon className="size-5" aria-hidden /></span><h2 className="text-base font-semibold">{title}</h2><p className="mt-1 text-muted-foreground">{text}</p></div>
          ))}
        </section>
      </main>
      <footer className="flex flex-wrap justify-between gap-4 border-t py-6 text-muted-foreground">
        <span><Credits /></span>
        <span className="flex gap-4"><Link href="/legal/privacidad" className="hover:underline">Privacidad</Link><Link href="/legal/terminos" className="hover:underline">Términos</Link></span>
      </footer>
    </div>
  );
}
