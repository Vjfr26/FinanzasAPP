"use client";

import React, { useState } from "react";
import { useFinanceStore, selectAccountBalance } from "@/store/useFinanceStore";
import { Button } from "@/components/ui/button";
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
import { Account, Scope, Currency } from "@/types/finance";
import { Icon } from "@iconify/react";
import CardBox from "@/components/finance/common/CardBox";

const AccountsPage = () => {
    const store = useFinanceStore();
    const { accounts, addAccount, deleteAccount } = store;

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [formData, setFormData] = useState<Omit<Account, "id">>({
        name: "",
        initialBalance: 0,
        currency: "MXN",
        type: "BANK",
        color: "#3b82f6",
        scope: "PERSONAL",
        active: true
    });

    const handleSave = () => {
        addAccount(formData);
        setIsDialogOpen(false);
        setFormData({
            name: "",
            initialBalance: 0,
            currency: "MXN",
            type: "BANK",
            color: "#3b82f6",
            scope: "PERSONAL",
            active: true
        });
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold font-heading">Cuentas</h1>
                    <p className="text-muted-foreground text-sm">Gestiona tus bancos y carteras con saldo en tiempo real.</p>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                        <Button className="rounded-full px-6">
                            <Icon icon="solar:wallet-bold" className="mr-2" /> Nueva Cuenta
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Añadir Nueva Cuenta</DialogTitle>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="grid grid-cols-4 items-center gap-4">
                                <label className="text-right text-sm font-medium">Nombre</label>
                                <Input
                                    className="col-span-3"
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <label className="text-right text-sm font-medium">Saldo Inicial</label>
                                <Input
                                    type="number"
                                    className="col-span-3"
                                    value={formData.initialBalance}
                                    onChange={e => setFormData({ ...formData, initialBalance: parseFloat(e.target.value) })}
                                />
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <label className="text-right text-sm font-medium">Tipo</label>
                                <Select value={formData.type} onValueChange={val => setFormData({ ...formData, type: val as any })}>
                                    <SelectTrigger className="col-span-3">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="BANK">Banco / Institución</SelectItem>
                                        <SelectItem value="CASH">Efectivo / Wallet</SelectItem>
                                        <SelectItem value="CREDIT_CARD">Tarjeta de Crédito</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <label className="text-right text-sm font-medium">Ámbito</label>
                                <Select value={formData.scope} onValueChange={val => setFormData({ ...formData, scope: val as Scope })}>
                                    <SelectTrigger className="col-span-3">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="PERSONAL">Personal</SelectItem>
                                        <SelectItem value="BUSINESS">Negocios</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button onClick={handleSave} className="w-full">Crear Cuenta</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {accounts.map((acc) => {
                    const currentBalance = selectAccountBalance(store, acc.id);
                    return (
                        <CardBox key={acc.id} className="relative overflow-hidden group hover:border-primary/50 transition-all border-border/50 shadow-sm hover:shadow-md">
                            <div
                                className="absolute top-0 left-0 w-1.5 h-full opacity-70 group-hover:opacity-100"
                                style={{ backgroundColor: acc.color }}
                            />
                            <div className="flex justify-between items-start">
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-[10px] font-bold uppercase py-0.5 px-2 bg-muted rounded-full text-muted-foreground">{acc.type}</span>
                                        <span className="text-[10px] font-bold uppercase py-0.5 px-2 bg-primary/10 rounded-full text-primary">{acc.scope}</span>
                                    </div>
                                    <h3 className="text-lg font-bold tracking-tight">{acc.name}</h3>
                                </div>
                                <div className={`p-2.5 rounded-xl bg-primary/10 text-primary`}>
                                    <Icon icon={acc.type === 'BANK' ? 'solar:bank-bold' : acc.type === 'CASH' ? 'solar:wallet-money-bold' : 'solar:card-bold'} className="text-2xl" />
                                </div>
                            </div>

                            <div className="mt-6 flex items-baseline gap-2">
                                <h2 className={`text-3xl font-black ${currentBalance < 0 ? 'text-error' : 'text-foreground'}`}>
                                    ${(currentBalance ?? 0).toLocaleString()}
                                </h2>
                                <span className="text-sm font-bold text-muted-foreground">{acc.currency}</span>
                            </div>

                            <div className="mt-2 text-[11px] text-muted-foreground flex gap-4">
                                <span>Saldo Inicial: ${(acc.initialBalance ?? 0).toLocaleString()}</span>
                            </div>

                            <div className="flex justify-end mt-6 gap-2">
                                <Button variant="ghost" size="icon" className="hover:bg-error/10 hover:text-error rounded-full" onClick={() => deleteAccount(acc.id)}>
                                    <Icon icon="solar:trash-bin-trash-bold" />
                                </Button>
                            </div>
                        </CardBox>
                    );
                })}
                {accounts.length === 0 && (
                    <div className="col-span-full py-20 text-center border-2 border-dashed rounded-xl border-border">
                        <Icon icon="solar:wallet-2-bold" className="text-4xl mx-auto mb-2 text-muted-foreground" />
                        <p className="text-muted-foreground">No tienes cuentas configuradas.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AccountsPage;
