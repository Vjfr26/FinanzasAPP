import { centsToInput } from "@/lib/finance/money";
import { toCsv } from "@/lib/finance/statement";
import { getContext } from "@/server/context";
import { readFilters } from "@/server/filters";
import { getAccounts, getCategories, getTransactions } from "@/server/queries";

const TYPE = { INCOME: "Ingreso", EXPENSE: "Gasto", TRANSFER: "Transferencia" };

export async function GET(request: Request) {
  const ctx = await getContext();
  if (!ctx) return new Response("Inicia sesión.", { status: 401 });
  const { filters } = readFilters(Object.fromEntries(new URL(request.url).searchParams));
  const [{ rows }, accounts, categories] = await Promise.all([getTransactions(ctx, filters, 1, 100_000), getAccounts(ctx), getCategories(ctx)]);
  const account = new Map(accounts.map((a) => [a.id, a]));
  const category = new Map(categories.map((c) => [c.id, c.name]));
  const csv = toCsv(
    ["Fecha", "Descripción", "Tipo", "Importe", "Moneda", "Cuenta", "Cuenta destino", "Categoría", "Notas"],
    rows.map((t) => [
      t.date, t.description, TYPE[t.type], centsToInput(t.type === "INCOME" ? t.amountCents : -t.amountCents),
      account.get(t.accountId)?.currency ?? "", account.get(t.accountId)?.name ?? "", (t.toAccountId && account.get(t.toAccountId)?.name) || "",
      (t.categoryId && category.get(t.categoryId)) || "", t.notes ?? "",
    ]),
  );
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="movimientos-${ctx.today}.csv"` },
  });
}
