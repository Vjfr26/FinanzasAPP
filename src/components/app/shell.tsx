"use client";

import {
  ArrowLeftRight, ChartColumn, ChartLine, FileText, Goal, HandCoins, LayoutDashboard, LogOut, Menu as MenuIcon, Moon, PiggyBank, Plus, Repeat, Settings, ShieldCheck, Sun, Tags, UserRound, Wallet, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useState, type ReactNode } from "react";
import { TransactionDialog } from "@/components/forms/transaction-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";

const NAV: { heading: string; items: { label: string; href: string; icon: LucideIcon }[] }[] = [
  { heading: "Día a día", items: [
    { label: "Resumen", href: "/overview", icon: LayoutDashboard },
    { label: "Movimientos", href: "/transactions", icon: ArrowLeftRight },
    { label: "Cuentas", href: "/accounts", icon: Wallet },
    { label: "Servicios y suscripciones", href: "/servicios", icon: Repeat },
    { label: "Facturas", href: "/facturas", icon: FileText },
  ] },
  { heading: "Planificar", items: [
    { label: "Presupuestos", href: "/budgets", icon: PiggyBank },
    { label: "Metas", href: "/goals", icon: Goal },
    { label: "Deudas y financiación", href: "/debts", icon: HandCoins },
    { label: "Inversiones", href: "/investments", icon: ChartLine },
  ] },
  { heading: "Analizar", items: [{ label: "Informes", href: "/reports", icon: ChartColumn }] },
  { heading: "Ajustes", items: [
    { label: "Categorías", href: "/categories", icon: Tags },
    { label: "Configuración", href: "/settings", icon: Settings },
  ] },
];

function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <Link href="/overview" onClick={onNavigate} className="px-2 pt-1"><Logo /></Link>
      <nav aria-label="Principal" className="flex-1 space-y-5 overflow-y-auto">
        {NAV.map((group) => (
          <div key={group.heading}>
            <p className="mb-1.5 px-3 text-xs font-medium text-muted-foreground">{group.heading}</p>
            <ul className="space-y-0.5">
              {group.items.map(({ label, href, icon: Icon }) => {
                const active = pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <li key={href}>
                    <Link href={href} onClick={onNavigate} aria-current={active ? "page" : undefined}
                      className={cn("flex items-center gap-3 rounded-lg px-3 py-2 font-medium transition-colors", active ? "bg-accent text-link" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                      <Icon className="size-4.5 shrink-0" aria-hidden />{label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  );
}

function ThemeButton() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <Button variant="ghost" size="icon" aria-label="Cambiar entre modo claro y oscuro" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
      <Sun className="hidden dark:block" /><Moon className="dark:hidden" />
    </Button>
  );
}

function UserMenu({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const signOut = async () => {
    await authClient.signOut();
    router.push("/auth/login");
    router.refresh();
  };
  return (
    <Menu>
      <MenuTrigger asChild><Button variant="outline" size="icon" aria-label="Tu cuenta" className="rounded-full"><UserRound /></Button></MenuTrigger>
      <MenuContent>
        <div className="px-2.5 py-2"><p className="truncate font-semibold">{name}</p><p className="truncate text-xs text-muted-foreground">{email}</p></div>
        <MenuSeparator />
        <MenuItem asChild><Link href="/settings"><Settings aria-hidden />Configuración</Link></MenuItem>
        <MenuItem asChild><Link href="/settings#seguridad"><ShieldCheck aria-hidden />Seguridad y datos</Link></MenuItem>
        <MenuSeparator />
        <MenuItem onSelect={signOut}><LogOut aria-hidden />Cerrar sesión</MenuItem>
      </MenuContent>
    </Menu>
  );
}

export function Shell({ user, children }: { user: { name: string; email: string }; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-dvh lg:pl-64">
      <a href="#contenido" className="sr-only z-50 rounded-lg bg-card p-3 focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Saltar al contenido</a>
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r bg-card lg:block"><Navigation /></aside>
      <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-card/95 px-4 backdrop-blur sm:px-6">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button variant="ghost" size="icon" className="lg:hidden" aria-label="Abrir menú"><MenuIcon /></Button></DialogTrigger>
          <DialogContent side="left" title="Menú"><Navigation onNavigate={() => setOpen(false)} /></DialogContent>
        </Dialog>
        <span className="font-bold lg:hidden">FinanzasAPP</span>
        <div className="ml-auto flex items-center gap-2">
          <TransactionDialog trigger={<Button aria-label="Añadir movimiento"><Plus aria-hidden /><span className="hidden sm:inline">Añadir movimiento</span></Button>} />
          <ThemeButton />
          <UserMenu {...user} />
        </div>
      </header>
      <main id="contenido" className="mx-auto max-w-7xl p-4 pb-16 sm:p-6">{children}</main>
    </div>
  );
}
