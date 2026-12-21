import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { invoiceFiles } from "@/db/schema";
import { getContext } from "@/server/context";

/** Sirve el PDF por identificador y solo a su dueño. Nunca acepta rutas de archivos. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getContext();
  if (!ctx) return new Response("Inicia sesión.", { status: 401 });
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return new Response("No encontrado.", { status: 404 });
  const [file] = await db()
    .select({ content: invoiceFiles.content })
    .from(invoiceFiles)
    .where(and(eq(invoiceFiles.userId, ctx.userId), eq(invoiceFiles.invoiceId, id.data)));
  if (!file) return new Response("No encontrado.", { status: 404 });
  return new Response(new Uint8Array(file.content), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="factura-${id.data.slice(0, 8)}.pdf"` },
  });
}
