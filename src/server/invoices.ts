import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { invoiceFiles, invoices, type Currency } from "@/db/schema";
import { UserError } from "./action";

export const MAX_PDF_BYTES = 5 * 1024 * 1024;

/** Comprueba el contenido real, no la extensión ni el tipo que declara el navegador. */
export function assertPdf(content: Buffer) {
  if (content.length > MAX_PDF_BYTES) throw new UserError("El PDF no puede superar los 5 MB.", "file");
  if (!content.subarray(0, 1024).includes("%PDF-")) throw new UserError("El archivo no es un PDF válido.", "file");
}

export interface IncomingInvoice {
  provider: string;
  number: string;
  issueDate: string;
  dueDate: string | null;
  amountCents: number;
  currency: Currency;
  status: "PENDING" | "PAID";
  file: Buffer | null;
}

/** Alta o actualización desde la API. Una factura ya pagada nunca vuelve a pendiente. */
export async function upsertInvoices(userId: string, incoming: IncomingInvoice[]) {
  return db().transaction(async (tx) => {
    let created = 0;
    for (const { file, ...values } of incoming) {
      const [row] = await tx
        .insert(invoices)
        .values({ ...values, userId, source: "API" })
        .onConflictDoUpdate({
          target: [invoices.userId, invoices.provider, invoices.number],
          set: {
            issueDate: values.issueDate,
            dueDate: values.dueDate,
            amountCents: values.amountCents,
            currency: values.currency,
            status: sql`case when ${invoices.status} = 'PAID' then 'PAID'::invoice_status else excluded.status end`,
            updatedAt: new Date(),
          },
        })
        .returning({ id: invoices.id, isNew: sql<boolean>`xmax = 0` });
      if (row.isNew) created++;
      if (file) {
        await tx
          .insert(invoiceFiles)
          .values({ invoiceId: row.id, userId, size: file.length, content: file })
          .onConflictDoUpdate({ target: invoiceFiles.invoiceId, set: { size: file.length, content: file } });
      }
    }
    return { created, updated: incoming.length - created };
  });
}
