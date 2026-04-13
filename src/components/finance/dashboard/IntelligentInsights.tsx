"use client";

import CardBox from "@/components/finance/common/CardBox";
import { Icon } from "@iconify/react";

export const IntelligentInsights = () => {
  return (
    <CardBox className="border border-indigo-100 dark:border-indigo-900 bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-950/40 dark:to-purple-950/40 shadow-sm shadow-slate-200/50 dark:shadow-none p-6">
      <div className="flex justify-between items-center mb-4">
        <h4 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
           <Icon icon="solar:magic-stick-3-bold-duotone" className="text-indigo-600 text-2xl" /> IA Financiera
        </h4>
        <span className="bg-indigo-200 dark:bg-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-bold px-3 py-1 rounded-full uppercase">Nuevo</span>
      </div>

      <div className="text-center py-5 px-2">
        <p className="text-base font-medium text-slate-700 dark:text-slate-300 italic mb-6 leading-relaxed">
          "Puedes ahorrar <span className="font-bold text-emerald-600">€120 al mes</span> optimizando tus suscripciones y refinanciando tu préstamo."
        </p>
        <button className="w-full bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900 shadow-sm hover:shadow-md py-3 rounded-xl text-sm font-bold transition-all flex justify-center items-center gap-2">
          <Icon icon="solar:sparkles-bold" className="text-lg" /> Ver Recomendaciones
        </button>
      </div>
    </CardBox>
  );
};
