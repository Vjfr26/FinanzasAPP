"use client";

import React from "react";
import CardBox from "@/components/finance/common/CardBox";
import { Icon } from "@iconify/react";

export const ServicesSummary = () => {
  const categories = [
    { name: "Servicios Básicos", amount: 380.00, percentage: "10%", icon: "solar:lightbulb-bold-duotone", color: "text-amber-500", bg: "bg-amber-100 dark:bg-amber-900/30", isDark: false },
    { name: "Suscripciones", amount: 129.96, percentage: "4%", icon: "solar:play-bold-duotone", color: "text-rose-500", bg: "bg-rose-100 dark:bg-rose-900/30", isDark: false },
    { name: "Préstamos", amount: 850.00, percentage: "23%", icon: "solar:bus-bold-duotone", color: "text-orange-500", bg: "bg-orange-100 dark:bg-orange-900/30", isDark: false },
    { name: "Financiamientos", amount: 450.00, percentage: "12%", icon: "solar:card-bold-duotone", color: "text-blue-500", bg: "bg-blue-100 dark:bg-blue-900/30", isDark: false },
    { name: "Gastos Variables", amount: 1840.54, percentage: "51%", icon: "solar:cart-large-bold-duotone", color: "text-slate-500", bg: "bg-slate-100 dark:bg-slate-800", isDark: true },
  ];

  const total = categories.reduce((acc, curr) => acc + curr.amount, 0);

  return (
    <CardBox className="border-none shadow-sm shadow-slate-200/50 dark:shadow-none p-6">
      <div className="flex justify-between items-center mb-8">
        <h4 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-0">Egresos por Categoría</h4>
        <p className="text-sm font-semibold text-slate-500">
          Total: <span className="text-rose-500 font-bold">€{total.toLocaleString(undefined, {minimumFractionDigits: 2})}</span>
        </p>
      </div>

      <div className="flex border-b border-slate-100 dark:border-slate-800 mb-6 pb-2">
        <button className="text-sm font-bold text-indigo-600 border-b-2 border-indigo-600 pb-2 px-4">Este Mes</button>
        <button className="text-sm font-semibold text-slate-400 hover:text-slate-600 pb-2 px-4">Tendencia (6M)</button>
      </div>

      <div className="space-y-4">
        {categories.map((cat, idx) => (
          <div key={idx} className="flex justify-between items-center group cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 p-3 -mx-3 rounded-xl transition-colors">
            <div className="flex items-center gap-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${cat.bg}`}>
                <Icon icon={cat.icon} className={`text-xl ${cat.color}`} />
              </div>
              <p className="text-base font-bold text-slate-800 dark:text-slate-200">{cat.name}</p>
            </div>
            <div className="text-right flex items-center gap-6">
              <p className="text-base font-bold text-slate-800 dark:text-slate-200">
                €{cat.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
              <p className={`text-xs w-10 font-bold text-right ${cat.isDark ? 'text-rose-500' : 'text-slate-400'}`}>
                {cat.percentage}
              </p>
            </div>
          </div>
        ))}
      </div>
    </CardBox>
  );
};
