"use client";

import React, { useState, useMemo } from "react";
import { useFinanceStore } from "@/store/useFinanceStore";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select";
import { Transaction, TransactionType, Scope } from "@/types/finance";
import { Icon } from "@iconify/react";
import { format } from "date-fns";
import CardBox from "@/components/finance/common/CardBox";
import { Badge } from "@/components/ui/badge";

const TransactionsPage = () => {
    const { transactions, accounts, categories, addTransaction, deleteTransaction } = useFinanceStore();

    const [search, setSearch] = useState("");
    const [scopeFilter, setScopeFilter] = useState<Scope | "ALL">("ALL");
    const [typeFilter, setTypeFilter] = useState<TransactionType | "ALL">("ALL");

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [formData, setFormData] = useState<Omit<Transaction, "id">>({
        date: new Date().toISOString().split("T")[0],
        description: "",
        amount: 0,
        type: "EXPENSE",
        accountId: accounts[0]?.id || "",
        categoryId: categories[0]?.id || "",
        currency: "MXN",
        scope: "PERSONAL"
    });

    const filteredTransactions = useMemo(() => {
        return transactions.filter(t => {
            const matchSearch = t.description.toLowerCase().includes(search.toLowerCase());
            const matchScope = scopeFilter === "ALL" || t.scope === scopeFilter;
            const matchType = typeFilter === "ALL" || t.type === typeFilter;
            return matchSearch && matchScope && matchType;
        });
    }, [transactions, search, scopeFilter, typeFilter]);

    const handleSave = () => {
        addTransaction(formData);
        setIsDialogOpen(false);
        setFormData({
            date: new Date().toISOString().split("T")[0],
            description: "",
            amount: 0,
            type: "EXPENSE",
            accountId: accounts[0]?.id || "",
            categoryId: categories[0]?.id || "",
            currency: "MXN",
            scope: "PERSONAL"
        });
    };

    const exportCSV = () => {
        const headers = ["Fecha", "Descripción", "Monto", "Tipo", "Cuenta", "Categoría", "Ámbito"];
        const rows = filteredTransactions.map(t => [
            format(new Date(t.date), "dd/MM/yyyy"),
            t.description,
            t.amount,
            t.type,
            accounts.find(a => a.id === t.accountId)?.name || "N/A",
            categories.find(c => c.id === t.categoryId)?.name || "N/A",
            t.scope
        ]);

        const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `transacciones_${format(new Date(), "yyyyMMdd")}.csv`;
        link.click();
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Transacciones</h1>
                    <p className="text-muted-foreground text-sm">Historial de movimientos y gestión de gastos.</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" className="rounded-full" onClick={exportCSV}>
                        <Icon icon="solar:download-minimalistic-bold" className="mr-2" /> Exportar
                    </Button>
                    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                            <Button className="rounded-full shadow-lg shadow-primary/20 px-6">
                                <Icon icon="solar:add-circle-bold" className="mr-2 text-lg" /> Nuevo Movimiento
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[500px]">
                            <DialogHeader>
                                <DialogTitle>Registrar Transacción</DialogTitle>
                            </DialogHeader>
                            <div className="grid gap-6 py-4">
                                <div className="flex gap-4">
                                    <div className="flex-1 space-y-1.5">
                                        <label className="text-xs font-bold uppercase text-muted-foreground">Fecha</label>
                                        <Input type="date" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} />
                                    </div>
                                    <div className="flex-1 space-y-1.5">
                                        <label className="text-xs font-bold uppercase text-muted-foreground">Tipo</label>
                                        <Select value={formData.type} onValueChange={val => setFormData({ ...formData, type: val as any })}>
                                            <SelectTrigger><SelectValue /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="INCOME">Ingreso (+)</SelectItem>
                                                <SelectItem value="EXPENSE">Gasto (-)</SelectItem>
                                                <SelectItem value="TRANSFER">Transferencia (⇄)</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold uppercase text-muted-foreground">Descripción</label>
                                    <Input placeholder="Ej. Pago Netflix, Freelance Job..." value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />
                                </div>

                                <div className="flex gap-4">
                                    <div className="flex-1 space-y-1.5">
                                        <label className="text-xs font-bold uppercase text-muted-foreground">Monto</label>
                                        <Input type="number" placeholder="0.00" value={formData.amount} onChange={e => setFormData({ ...formData, amount: parseFloat(e.target.value) })} />
                                    </div>
                                    <div className="flex-1 space-y-1.5">
                                        <label className="text-xs font-bold uppercase text-muted-foreground">Ámbito</label>
                                        <Select value={formData.scope} onValueChange={val => setFormData({ ...formData, scope: val as Scope })}>
                                            <SelectTrigger><SelectValue /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="PERSONAL">Personal</SelectItem>
                                                <SelectItem value="BUSINESS">Negocios</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                <div className="flex gap-4">
                                    <div className="flex-1 space-y-1.5">
                                        <label className="text-xs font-bold uppercase text-muted-foreground">Cuenta Origen</label>
                                        <Select value={formData.accountId} onValueChange={val => setFormData({ ...formData, accountId: val })}>
                                            <SelectTrigger><SelectValue /></SelectTrigger>
                                            <SelectContent>
                                                {accounts.map(acc => <SelectItem key={acc.id} value={acc.id}>{acc.name}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    {formData.type === 'TRANSFER' && (
                                        <div className="flex-1 space-y-1.5">
                                            <label className="text-xs font-bold uppercase text-muted-foreground">Cuenta Destino</label>
                                            <Select value={formData.toAccountId} onValueChange={val => setFormData({ ...formData, toAccountId: val })}>
                                                <SelectTrigger><SelectValue /></SelectTrigger>
                                                <SelectContent>
                                                    {accounts.filter(acc => acc.id !== formData.accountId).map(acc => <SelectItem key={acc.id} value={acc.id}>{acc.name}</SelectItem>)}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    )}
                                    {formData.type !== 'TRANSFER' && (
                                        <div className="flex-1 space-y-1.5">
                                            <label className="text-xs font-bold uppercase text-muted-foreground">Categoría</label>
                                            <Select value={formData.categoryId} onValueChange={val => setFormData({ ...formData, categoryId: val })}>
                                                <SelectTrigger><SelectValue /></SelectTrigger>
                                                <SelectContent>
                                                    {categories.map(cat => <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>)}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <DialogFooter>
                                <Button variant="outline" onClick={() => setIsDialogOpen(false)} className="rounded-full">Cancelar</Button>
                                <Button onClick={handleSave} className="rounded-full px-8">Guardar</Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>

            <CardBox>
                <div className="flex flex-col md:flex-row gap-4 mb-8">
                    <div className="relative flex-1">
                        <Icon icon="solar:magnifer-linear" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Buscar por descripción..."
                            className="pl-10"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />
                    </div>
                    <Select value={scopeFilter} onValueChange={val => setScopeFilter(val as any)}>
                        <SelectTrigger className="md:max-w-[160px]"><SelectValue placeholder="Ámbito" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">Cualquier Ámbito</SelectItem>
                            <SelectItem value="PERSONAL">Personal</SelectItem>
                            <SelectItem value="BUSINESS">Negocios</SelectItem>
                        </SelectContent>
                    </Select>
                    <Select value={typeFilter} onValueChange={val => setTypeFilter(val as any)}>
                        <SelectTrigger className="md:max-w-[160px]"><SelectValue placeholder="Tipo" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">Cualquier Tipo</SelectItem>
                            <SelectItem value="INCOME">Ingresos</SelectItem>
                            <SelectItem value="EXPENSE">Gastos</SelectItem>
                            <SelectItem value="TRANSFER">Transferencias</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="rounded-xl border overflow-hidden">
                    <Table>
                        <TableHeader className="bg-muted/50">
                            <TableRow>
                                <TableHead className="font-bold py-4">Fecha</TableHead>
                                <TableHead className="font-bold py-4">Descripción</TableHead>
                                <TableHead className="font-bold py-4">Categoría / Info</TableHead>
                                <TableHead className="font-bold py-4">Cuenta</TableHead>
                                <TableHead className="font-bold py-4 text-right">Monto</TableHead>
                                <TableHead className="w-[50px]"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredTransactions.map((t) => (
                                <TableRow key={t.id} className="hover:bg-muted/30">
                                    <TableCell className="text-[12px] font-medium text-muted-foreground whitespace-nowrap">
                                        {format(new Date(t.date), "dd/MM/yyyy")}
                                    </TableCell>
                                    <TableCell>
                                        <div className="font-bold text-sm tracking-tight">{t.description}</div>
                                        <Badge variant="outline" className="text-[9px] uppercase mt-1 px-1.5 py-0 font-black tracking-widest bg-primary/5 border-primary/20 text-primary">{t.scope}</Badge>
                                    </TableCell>
                                    <TableCell>
                                        {t.type === 'TRANSFER' ? (
                                            <Badge variant="secondary" className="bg-info/10 text-info hover:bg-info/10 border-none font-bold text-[10px]">TRANSFERENCIA</Badge>
                                        ) : (
                                            <div className="flex items-center gap-2">
                                                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: categories.find(c => c.id === t.categoryId)?.color || '#ccc' }} />
                                                <span className="text-sm">{categories.find(c => c.id === t.categoryId)?.name || "Sin cat."}</span>
                                            </div>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <span className="text-sm font-medium">{accounts.find(a => a.id === t.accountId)?.name || "N/A"}</span>
                                        {t.toAccountId && <span className="text-xs text-muted-foreground block">→ {accounts.find(a => a.id === t.toAccountId)?.name}</span>}
                                    </TableCell>
                                    <TableCell className={`text-right font-black text-base ${t.type === 'INCOME' ? 'text-success' : t.type === 'EXPENSE' ? 'text-error' : 'text-info'}`}>
                                        {t.type === 'INCOME' ? '+' : t.type === 'EXPENSE' ? '-' : ''}${t.amount.toLocaleString()}
                                    </TableCell>
                                    <TableCell>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-error/10 hover:text-error rounded-full" onClick={() => deleteTransaction(t.id)}>
                                            <Icon icon="solar:trash-bin-trash-bold" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {filteredTransactions.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center py-20 text-muted-foreground italic">
                                        <Icon icon="solar:document-text-bold" className="text-3xl mx-auto mb-2 opacity-20" />
                                        No se encontraron movimientos con los filtros actuales.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardBox>
        </div>
    );
};

export default TransactionsPage;
