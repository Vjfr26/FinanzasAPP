"use client";

import React from "react";
import { useFinanceStore } from "@/store/useFinanceStore";
import CardBox from "@/components/finance/common/CardBox";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select";
import { Scope, Currency } from "@/types/finance";
import { Icon } from "@iconify/react";
import { Badge } from "@/components/ui/badge";

const SettingsPage = () => {
    const { settings, updateSettings } = useFinanceStore();

    const handleReset = () => {
        if (confirm("¿Estás seguro de que deseas borrar TODOS los datos? Esta acción no se puede deshacer.")) {
            localStorage.removeItem('finance-storage');
            window.location.reload();
        }
    };

    return (
        <div className="space-y-6 max-w-2xl mx-auto md:mx-0">
            <div>
                <h1 className="text-2xl font-bold tracking-tight">Configuración</h1>
                <p className="text-muted-foreground text-sm">Gestiona tus preferencias regionales y de visualización.</p>
            </div>

            <CardBox className="border-border/50 shadow-sm">
                <div className="space-y-8 p-2">
                    <div className="flex flex-col gap-4">
                        <div className="flex items-center gap-2">
                            <p className="text-sm font-bold tracking-tight">Preferencias Regionales</p>
                            <Badge variant="outline" className="text-[9px] py-0">LOCAL</Badge>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-bold uppercase text-muted-foreground">Moneda Base</label>
                            <Select
                                value={settings.baseCurrency}
                                onValueChange={val => updateSettings({ baseCurrency: val as Currency })}
                            >
                                <SelectTrigger className="rounded-lg h-11 border-border/60">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="MXN">Peso Mexicano (MXN)</SelectItem>
                                    <SelectItem value="USD">Dólar Estadounidense (USD)</SelectItem>
                                    <SelectItem value="EUR">Euro (EUR)</SelectItem>
                                    <SelectItem value="GBP">Libra Esterlina (GBP)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-bold uppercase text-muted-foreground">Vista Inicial (Scope)</label>
                            <Select
                                value={settings.defaultScope}
                                onValueChange={val => updateSettings({ defaultScope: val as Scope })}
                            >
                                <SelectTrigger className="rounded-lg h-11 border-border/60">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="PERSONAL">Ambiente Personal</SelectItem>
                                    <SelectItem value="BUSINESS">Ambiente de Negocios</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="pt-6 border-t border-border/60">
                        <div className="flex flex-col gap-4">
                            <div>
                                <p className="text-sm font-bold tracking-tight text-error mb-1">Zona de Peligro</p>
                                <p className="text-xs text-muted-foreground">Cuidado: Estas acciones borran permanentemente tu historial local.</p>
                            </div>
                            <div className="flex flex-col sm:flex-row gap-2">
                                <Button variant="outline" className="border-error/20 text-error hover:bg-error/5 hover:text-error rounded-full h-11 px-6" onClick={handleReset}>
                                    <Icon icon="solar:refresh-circle-bold" className="mr-2 text-lg" /> Resetear Todos los Datos
                                </Button>
                            </div>
                        </div>
                    </div>

                    <div className="pt-6 flex flex-col items-center">
                        <div className="w-12 h-12 bg-primary/5 rounded-2xl flex items-center justify-center text-primary/40 mb-3 border border-primary/10">
                            <Icon icon="solar:chart-2-bold" className="text-2xl" />
                        </div>
                        <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">FinanzasAPP Core</p>
                        <p className="text-[10px] text-muted-foreground font-medium italic opacity-60">Engineered with Clean Architecture v1.0.0</p>
                    </div>
                </div>
            </CardBox>
        </div>
    );
};

export default SettingsPage;
