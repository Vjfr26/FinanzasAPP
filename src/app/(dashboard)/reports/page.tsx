"use client";

import React from "react";
import CardBox from "@/components/finance/common/CardBox";
import { Icon } from "@iconify/react";

const ReportsPage = () => {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold tracking-tight">Informes</h1>
                <p className="text-muted-foreground text-sm">Visualiza tu rendimiento y salud financiera a largo plazo.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <CardBox className="h-64 flex flex-col items-center justify-center border-dashed border-2 opacity-60">
                    <Icon icon="solar:chart-square-bold" className="text-4xl mb-3 text-primary/40" />
                    <p className="font-bold text-sm">Gráfico de Gastos por Categoría</p>
                    <p className="text-[10px] uppercase tracking-widest mt-1">Próximamente en v1.1.0</p>
                </CardBox>
                <CardBox className="h-64 flex flex-col items-center justify-center border-dashed border-2 opacity-60">
                    <Icon icon="solar:graph-up-bold" className="text-4xl mb-3 text-success/40" />
                    <p className="font-bold text-sm">Evolución de Patrimonio Neto</p>
                    <p className="text-[10px] uppercase tracking-widest mt-1">Próximamente en v1.1.0</p>
                </CardBox>
            </div>

            <CardBox className="p-12 text-center bg-primary/5 border-none shadow-none">
                <Icon icon="solar:crown-minimalistic-bold" className="text-5xl mx-auto mb-4 text-warning" />
                <h2 className="text-xl font-black mb-2">Desbloquea Reportes Avanzados</h2>
                <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">Obtén proyecciones basadas en IA, análisis de flujo de caja profundo y exportación masiva en múltiples formatos.</p>
                <div className="flex justify-center">
                    <div className="bg-primary text-white font-bold py-2 px-8 rounded-full text-sm cursor-pointer hover:scale-105 transition-transform">Mejorar a Pro</div>
                </div>
            </CardBox>
        </div>
    );
};

export default ReportsPage;
