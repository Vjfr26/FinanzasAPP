"use client";

import React, { useState } from "react";
import { useFinanceStore } from "@/store/useFinanceStore";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Icon } from "@iconify/react";
import CardBox from "@/components/finance/common/CardBox";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select";
import { Category, TransactionType } from "@/types/finance";
import { Badge } from "@/components/ui/badge";

const CategoriesPage = () => {
    const { categories, addCategory, deleteCategory } = useFinanceStore();
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [formData, setFormData] = useState<Omit<Category, "id">>({
        name: "",
        icon: "solar:tag-bold",
        color: "#3b82f6",
        type: "EXPENSE"
    });

    const handleSave = () => {
        addCategory(formData);
        setIsDialogOpen(false);
        setFormData({
            name: "",
            icon: "solar:tag-bold",
            color: "#3b82f6",
            type: "EXPENSE"
        });
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Categorías</h1>
                    <p className="text-muted-foreground text-sm">Organiza y segmenta tus movimientos financieros.</p>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                        <Button className="rounded-full px-6">
                            <Icon icon="solar:tag-bold" className="mr-2" /> Nueva Categoría
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Añadir Categoría</DialogTitle>
                        </DialogHeader>
                        <div className="grid gap-6 py-4">
                            <div className="space-y-2">
                                <label className="text-xs font-bold uppercase text-muted-foreground">Nombre</label>
                                <Input
                                    placeholder="Ej. Restaurantes, Freelance..."
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-bold uppercase text-muted-foreground">Tipo de Movimiento</label>
                                <Select value={formData.type} onValueChange={val => setFormData({ ...formData, type: val as TransactionType })}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="INCOME">Ingreso (Entrada)</SelectItem>
                                        <SelectItem value="EXPENSE">Gasto (Salida)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-bold uppercase text-muted-foreground">Color de Marca</label>
                                <div className="flex gap-2">
                                    <Input
                                        type="color"
                                        className="w-12 h-10 p-1"
                                        value={formData.color}
                                        onChange={e => setFormData({ ...formData, color: e.target.value })}
                                    />
                                    <Input
                                        className="flex-1"
                                        value={formData.color}
                                        onChange={e => setFormData({ ...formData, color: e.target.value })}
                                    />
                                </div>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button onClick={handleSave} className="w-full rounded-full">Crear Categoría</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            <CardBox className="p-0 overflow-hidden border-border/50">
                <Table>
                    <TableHeader className="bg-muted/50">
                        <TableRow>
                            <TableHead className="font-bold py-4 pl-6">Muestra</TableHead>
                            <TableHead className="font-bold py-4">Nombre</TableHead>
                            <TableHead className="font-bold py-4">Tipo</TableHead>
                            <TableHead className="w-[100px] text-right pr-6">Acción</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {categories.map((cat) => (
                            <TableRow key={cat.id} className="hover:bg-muted/20">
                                <TableCell className="pl-6">
                                    <div
                                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white"
                                        style={{ backgroundColor: cat.color }}
                                    >
                                        <Icon icon={cat.icon || "solar:tag-bold"} className="text-xl" />
                                    </div>
                                </TableCell>
                                <TableCell className="font-black text-sm tracking-tight">{cat.name}</TableCell>
                                <TableCell>
                                    <Badge className={`${cat.type === 'INCOME' ? 'bg-success/10 text-success' : 'bg-error/10 text-error'} border-none shadow-none font-bold text-[10px]`}>
                                        {cat.type === 'INCOME' ? 'INGRESO' : 'GASTO'}
                                    </Badge>
                                </TableCell>
                                <TableCell className="text-right pr-6">
                                    <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-error/10 hover:text-error rounded-full" onClick={() => deleteCategory(cat.id)}>
                                        <Icon icon="solar:trash-bin-trash-bold" />
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardBox>
        </div>
    );
};

export default CategoriesPage;
