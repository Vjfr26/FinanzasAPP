import { Pencil, Plus, Trash2 } from "lucide-react";
import { CategoryIcon } from "@/components/app/icons";
import { PageHeader } from "@/components/app/shared";
import { CategoryDialog } from "@/components/forms/dialogs";
import { ConfirmDialog } from "@/components/forms/form-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { deleteCategory } from "@/server/actions/planning";
import { pageContext } from "@/server/page";
import { getCategories } from "@/server/queries";

export const metadata = { title: "Categorías" };

export default async function CategoriesPage() {
  const categories = await getCategories(await pageContext());
  return (
    <>
      <PageHeader title="Categorías" description="Cómo agrupas tus ingresos y tus gastos." />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        {([["EXPENSE", "Gastos"], ["INCOME", "Ingresos"]] as const).map(([kind, title]) => (
          <Card key={kind}>
            <CardTitle action={<CategoryDialog kind={kind} trigger={<Button variant="outline" size="sm" aria-label={`Añadir categoría de ${title.toLowerCase()}`}><Plus aria-hidden />Añadir</Button>} />}>{title}</CardTitle>
            <ul className="divide-y">
              {categories.filter((c) => c.kind === kind).map((c) => (
                <li key={c.id} className="flex items-center gap-3 py-2">
                  <CategoryIcon icon={c.icon} color={c.color} size="sm" />
                  <span className="min-w-0 flex-1 truncate font-medium">{c.name}</span>
                  <CategoryDialog category={c} trigger={<Button variant="ghost" size="icon" aria-label={`Editar ${c.name}`}><Pencil /></Button>} />
                  <ConfirmDialog title={`¿Eliminar ${c.name}?`} description="Los movimientos de esta categoría se conservan y quedan como «Sin categoría». Si tiene un presupuesto, se elimina." trigger={<Button variant="ghost" size="icon" aria-label={`Eliminar ${c.name}`}><Trash2 /></Button>} action={deleteCategory} values={{ id: c.id }} success="Categoría eliminada" />
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </>
  );
}
