import Link from "next/link";
import { PageHeader } from "@/components/app/shared";
import { ImportForm } from "@/components/forms/import-form";
import { Button } from "@/components/ui/button";
import { pageContext } from "@/server/page";
import { getCategoryHints } from "@/server/queries";

export const metadata = { title: "Importar del banco" };

export default async function ImportPage() {
  const ctx = await pageContext();
  return (
    <>
      <PageHeader title="Importar del banco" description="Descarga el extracto en CSV desde la web de tu banco y súbelo aquí. Verás los movimientos antes de guardarlos.">
        <Button asChild variant="outline"><Link href="/transactions">Volver a movimientos</Link></Button>
      </PageHeader>
      <ImportForm hints={await getCategoryHints(ctx)} />
    </>
  );
}
