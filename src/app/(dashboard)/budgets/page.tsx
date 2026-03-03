"use client";

import React from "react";
import CardBox from "@/components/finance/common/CardBox";
import { Icon } from "@iconify/react";
import { Progress } from "@/components/ui/progress";

const BudgetsPage = () => {
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Presupuestos</h1>
                    <p className="text-muted-foreground text-sm">Controla tus límites de gasto por categoría.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <CardBox>
                    <div className="flex justify-between items-center mb-4">
                        <p className="text-sm font-bold">Alimentación</p>
                        <p className="text-xs font-medium uppercase text-muted-foreground">Mensual</p>
                    </div>
                    <div className="flex justify-between items-end mb-2">
                        <h3 className="text-2xl font-black">$4,200 <span className="text-xs font-normal text-muted-foreground">/ $5,000</span></h3>
                        <p className="text-xs font-bold text-success">84%</p>
                    </div>
                    <Progress value={84} className="h-2 mb-4" />
                    <p className="text-[10px] text-muted-foreground italic">Te quedan $800 para este mes.</p>
                </CardBox>

                <CardBox className="border-dashed border-2 flex flex-col items-center justify-center h-full min-h-[160px] opacity-60 hover:opacity-100 transition-opacity cursor-pointer">
                    <Icon icon="solar:add-circle-bold" className="text-3xl mb-2 text-primary/40" />
                    <p className="font-bold text-sm">Nuevo Límite</p>
                </CardBox>
            </div>
        </div>
    );
};

export default BudgetsPage;
