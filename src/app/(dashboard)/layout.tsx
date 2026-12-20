import type { ReactNode } from "react";
import { AppDataProvider } from "@/components/app/data";
import { Shell } from "@/components/app/shell";
import { getSession } from "@/server/context";
import { pageContext } from "@/server/page";
import { getAccounts, getCategories } from "@/server/queries";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const ctx = await pageContext();
  const [session, accounts, categories] = await Promise.all([getSession(), getAccounts(ctx), getCategories(ctx)]);
  return (
    <AppDataProvider value={{
      baseCurrency: ctx.baseCurrency, today: ctx.today,
      accounts: accounts.map(({ id, name, currency, type, scope, archived }) => ({ id, name, currency, type, scope, archived })),
      categories: categories.map(({ id, name, kind, icon, color }) => ({ id, name, kind, icon, color })),
    }}>
      <Shell user={{ name: session!.user.name, email: session!.user.email }}>{children}</Shell>
    </AppDataProvider>
  );
}
