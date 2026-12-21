"use client";

import { FileUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, type DragEvent } from "react";
import { toast } from "sonner";
import { useAppData } from "@/components/app/data";
import { Money } from "@/components/app/shared";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDay } from "@/lib/finance/dates";
import { decodeText, readStatement, statementRows, type Field, type Statement } from "@/lib/finance/statement";
import { importTransactions } from "@/server/actions/transactions";
import { SelectField } from "./fields";
import { SubmitButton, useAction } from "./form-dialog";
import { AccountOptions } from "./transaction-dialog";

const COLUMNS: [Field, string][] = [["date", "Fecha"], ["description", "Descripción"], ["amount", "Importe (una sola columna)"], ["debit", "Cargos"], ["credit", "Abonos"]];
const MAX_ROWS = 5000;
const PREVIEW = 100;

export function ImportForm({ hints }: { hints: Record<string, string> }) {
  const router = useRouter();
  const { accounts, categories } = useAppData();
  const [fileName, setFileName] = useState("");
  const [statement, setStatement] = useState<Statement | null>(null);
  const [accountId, setAccountId] = useState(accounts.find((a) => !a.archived)?.id ?? "");
  const [chosen, setChosen] = useState<Record<number, string>>({});
  const currency = accounts.find((a) => a.id === accountId)?.currency ?? "EUR";
  const parsed = useMemo(() => (statement ? statementRows(statement) : null), [statement]);
  const categoryFor = (index: number, row: { description: string; cents: number }) => chosen[index] ?? hints[`${row.cents > 0 ? "INCOME" : "EXPENSE"}:${row.description.toLowerCase()}`] ?? "";

  const { run, pending } = useAction(importTransactions, {
    onSuccess: (data) => {
      const { imported, duplicates } = data as { imported: number; duplicates: number };
      toast.success(`${imported} movimientos importados${duplicates ? `. ${duplicates} ya estaban y no se han repetido` : ""}.`);
      router.push("/transactions");
    },
  });

  const open = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return void toast.error("El archivo es demasiado grande (máximo 5 MB).");
    if (/\.(xlsx?|pdf|ods)$/i.test(file.name)) return void toast.error("Ese formato no sirve todavía. En la web de tu banco elige «CSV», o abre el Excel y guárdalo como CSV.");
    const result = readStatement(decodeText(await file.arrayBuffer()));
    if (!result) return void toast.error("No hemos encontrado movimientos en ese archivo. Comprueba que sea un CSV.");
    setChosen({});
    setFileName(file.name);
    setStatement(result);
  };
  const drop = (event: DragEvent) => {
    event.preventDefault();
    void open(event.dataTransfer.files[0]);
  };
  const setColumn = (field: Field, value: string) => {
    const mapping = { ...statement!.mapping, [field]: value === "" ? undefined : Number(value) };
    if (field === "amount" && value) mapping.debit = mapping.credit = undefined;
    if ((field === "debit" || field === "credit") && value) mapping.amount = undefined;
    setStatement({ ...statement!, mapping });
  };

  if (!statement || !parsed) {
    return (
      <label onDragOver={(e) => e.preventDefault()} onDrop={drop} className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-input bg-card px-6 py-16 text-center hover:bg-muted has-focus-visible:outline-2 has-focus-visible:outline-link">
        <span className="mb-4 flex size-12 items-center justify-center rounded-full bg-accent text-link"><FileUp aria-hidden /></span>
        <span className="font-semibold">Elige el archivo CSV o arrástralo aquí</span>
        <span className="mt-1 text-muted-foreground">Se lee en tu dispositivo. Solo se guardan los movimientos que confirmes.</span>
        <input type="file" accept=".csv,.txt,.tsv,text/csv" className="sr-only" onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
    );
  }
  const { rows, skipped } = parsed;
  const submit = () => run({ accountId, rows: rows.slice(0, MAX_ROWS).map((row, i) => ({ ...row, categoryId: categoryFor(i, row) || null })) });
  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p><strong>{fileName}</strong> · {rows.length} movimientos listos{skipped.length > 0 && ` · ${skipped.length === 1 ? "1 línea descartada" : `${skipped.length} líneas descartadas`}`}</p>
          <Button variant="ghost" size="sm" onClick={() => setStatement(null)}>Elegir otro archivo</Button>
        </div>
        <SelectField label="¿De qué cuenta es este extracto?" value={accountId} onChange={(e) => setAccountId(e.target.value)} className="max-w-md"><AccountOptions /></SelectField>
        <details className="rounded-lg border p-3" open={rows.length === 0}>
          <summary className="cursor-pointer font-medium">Revisar las columnas</summary>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {COLUMNS.map(([field, label]) => (
              <SelectField key={field} label={label} value={statement.mapping[field] ?? ""} onChange={(e) => setColumn(field, e.target.value)}>
                <option value="">—</option>{statement.headers.map((header, i) => <option key={i} value={i}>{header || `Columna ${i + 1}`}</option>)}
              </SelectField>
            ))}
            <SelectField label="Formato de la fecha" value={statement.dateOrder} onChange={(e) => setStatement({ ...statement, dateOrder: e.target.value as "DMY" | "MDY" })}>
              <option value="DMY">Día / mes / año</option><option value="MDY">Mes / día / año</option>
            </SelectField>
          </div>
        </details>
        {skipped.length > 0 && (
          <details className="rounded-lg border p-3">
            <summary className="cursor-pointer font-medium">Ver las líneas descartadas</summary>
            <ul className="mt-3 max-h-48 space-y-1 overflow-y-auto text-xs text-muted-foreground">{skipped.slice(0, 200).map((s, i) => <li key={i}><strong>{s.reason}:</strong> {s.line}</li>)}</ul>
          </details>
        )}
        {rows.length > MAX_ROWS && <p className="text-warning">Se importarán los primeros {MAX_ROWS}. Divide el archivo para subir el resto.</p>}
      </Card>
      {rows.length > 0 && (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr className="border-b text-left text-muted-foreground"><th className="py-2 pr-4 font-medium">Fecha</th><th className="pr-4 font-medium">Descripción</th><th className="pr-4 font-medium">Categoría</th><th className="text-right font-medium">Importe</th></tr></thead>
              <tbody>
                {rows.slice(0, PREVIEW).map((row, i) => (
                  <tr key={i} className="border-b last:border-0">
                    <td className="whitespace-nowrap py-2 pr-4">{formatDay(row.date)}</td>
                    <td className="max-w-72 truncate pr-4">{row.description}</td>
                    <td className="pr-4">
                      <select aria-label={`Categoría de ${row.description}`} value={categoryFor(i, row)} onChange={(e) => setChosen({ ...chosen, [i]: e.target.value })} className="h-9 w-44 rounded-lg border border-input bg-card px-2">
                        <option value="">Sin categoría</option>
                        {categories.filter((c) => c.kind === (row.cents > 0 ? "INCOME" : "EXPENSE")).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </td>
                    <td className={`text-right font-medium ${row.cents > 0 ? "text-success" : ""}`}><Money cents={row.cents} currency={currency} sign /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length > PREVIEW && <p className="mt-3 text-muted-foreground">Y {rows.length - PREVIEW} más, que también se importarán.</p>}
        </Card>
      )}
      <div className="flex justify-end"><SubmitButton type="button" pending={pending} disabled={pending || rows.length === 0 || !accountId} onClick={submit}>Importar {Math.min(rows.length, MAX_ROWS)} movimientos</SubmitButton></div>
    </div>
  );
}
