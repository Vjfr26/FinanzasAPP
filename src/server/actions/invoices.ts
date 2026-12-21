"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { invoiceFiles, invoices } from "@/db/schema";
import { action, UserError } from "../action";
import { currency, day, id, name, optionalDay, optionalId, optionalMoney, positiveMoney } from "../fields";
import { assertPdf, MAX_PDF_BYTES } from "../invoices";
import { payInvoice, removeTransaction } from "../ledger";

export const saveInvoice = action(
  z
    .object({
      id: optionalId, provider: name(), number: name(60), issueDate: day, dueDate: optionalDay, amount: positiveMoney, currency,
      file: z.instanceof(File).optional().transform((file) => (file && file.size > 0 ? file : undefined)),
    })
    .refine((v) => !v.dueDate || v.dueDate >= v.issueDate, { path: ["dueDate"], message: "El vencimiento no puede ser anterior a la emisión." }),
  async ({ id, amount, file, ...input }, ctx) => {
    if (file && file.size > MAX_PDF_BYTES) throw new UserError("El PDF no puede superar los 5 MB.", "file");
    const content = file && Buffer.from(await file.arrayBuffer());
    if (content) assertPdf(content);
    const values = { ...input, amountCents: amount };
    await db().transaction(async (tx) => {
      const [row] = id
        ? await tx.update(invoices).set(values).where(and(eq(invoices.userId, ctx.userId), eq(invoices.id, id))).returning({ id: invoices.id })
        : await tx.insert(invoices).values({ ...values, userId: ctx.userId }).returning({ id: invoices.id });
      if (!row) throw new UserError("Esa factura ya no existe.");
      if (content) {
        await tx
          .insert(invoiceFiles)
          .values({ invoiceId: row.id, userId: ctx.userId, size: content.length, content })
          .onConflictDoUpdate({ target: invoiceFiles.invoiceId, set: { size: content.length, content } });
      }
    });
  },
);

export const registerInvoicePayment = action(
  z.object({ invoiceId: id, accountId: id, categoryId: optionalId, date: day, amount: optionalMoney }),
  ({ amount, ...input }, ctx) => payInvoice(ctx, { ...input, amountCents: amount }),
);

/** Marca como pagada sin crear un gasto (por ejemplo, porque ya está en el extracto importado). */
export const setInvoicePaid = action(z.object({ id, paid: z.boolean() }), async ({ id, paid }, ctx) => {
  const owned = and(eq(invoices.userId, ctx.userId), eq(invoices.id, id));
  const [invoice] = await db().select().from(invoices).where(owned);
  if (!invoice) throw new UserError("Esa factura ya no existe.");
  if (!paid && invoice.transactionId) await removeTransaction(ctx, invoice.transactionId);
  else await db().update(invoices).set({ status: paid ? "PAID" : "PENDING" }).where(owned);
});

export const deleteInvoice = action(z.object({ id }), async ({ id }, ctx) => {
  await db().delete(invoices).where(and(eq(invoices.userId, ctx.userId), eq(invoices.id, id)));
});
