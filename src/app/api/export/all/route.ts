import { eq } from "drizzle-orm";
import { db } from "@/db";
import { accounts, budgets, categories, debts, goals, invoices, recurringRules, seasons, settings, subscriptions, transactions, user, valuations } from "@/db/schema";
import { getContext } from "@/server/context";

/** Copia completa de los datos de la persona (derecho de portabilidad, art. 20 RGPD). */
export async function GET() {
  const ctx = await getContext();
  if (!ctx) return new Response("Inicia sesión.", { status: 401 });
  const tables = { settings, subscriptions, accounts, categories, transactions, recurringRules, seasons, valuations, budgets, goals, debts, invoices };
  const [profile] = await db().select({ name: user.name, email: user.email, createdAt: user.createdAt }).from(user).where(eq(user.id, ctx.userId));
  const data: Record<string, unknown> = {};
  for (const [name, table] of Object.entries(tables)) {
    const rows = await db().select().from(table).where(eq(table.userId, ctx.userId));
    data[name] = rows.map(({ userId: _, ...row }) => row);
  }
  return new Response(JSON.stringify({ format: "finanzasapp/1", exportedAt: new Date().toISOString(), profile, ...data }, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="finanzasapp-${ctx.today}.json"` },
  });
}
