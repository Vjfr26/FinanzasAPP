"use client";

import CardBox from "@/components/finance/common/CardBox";
import { Scope } from "@/types/finance";

export const FinancialFlowDiagram = ({ scope }: { scope: Scope }) => {
  return (
    <CardBox className="border-none shadow-sm shadow-slate-200/50 dark:shadow-none p-6">
      <div className="flex justify-between items-center mb-8">
        <h4 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-0">Flujo de Dinero</h4>
        <select className="text-sm bg-slate-50 dark:bg-slate-800 border-none rounded-lg px-3 py-1.5 outline-none font-semibold">
          <option>Mensual</option>
          <option>Semestral</option>
          <option>Anual</option>
        </select>
      </div>

      <div className="relative flex items-center justify-between w-full h-[260px] bg-slate-50 dark:bg-slate-900/50 rounded-2xl p-6 overflow-hidden border border-slate-100 dark:border-slate-800">
        {/* Placeholder SVG for flow lines */}
        <svg className="absolute inset-0 w-full h-full opacity-30" preserveAspectRatio="none">
           <path d="M 140 130 Q 280 65 420 65" fill="none" stroke="#f43f5e" strokeWidth="18" strokeLinecap="round" opacity="0.4"></path>
           <path d="M 140 130 Q 280 130 420 130" fill="none" stroke="#f59e0b" strokeWidth="24" strokeLinecap="round" opacity="0.4"></path>
           <path d="M 140 130 Q 280 195 420 195" fill="none" stroke="#10b981" strokeWidth="12" strokeLinecap="round" opacity="0.5"></path>
           
           <path d="M 640 65 Q 680 130 750 130" fill="none" stroke="#cbd5e1" strokeWidth="18" strokeLinecap="round" opacity="0.4"></path>
           <path d="M 640 130 Q 680 130 750 130" fill="none" stroke="#cbd5e1" strokeWidth="12" strokeLinecap="round" opacity="0.4"></path>
           <path d="M 640 195 Q 680 130 750 130" fill="none" stroke="#10b981" strokeWidth="24" strokeLinecap="round" opacity="0.5"></path>
        </svg>

        {/* Start: Ingresos */}
        <div className="z-10 bg-emerald-100 dark:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-800/50 py-6 px-4 rounded-2xl w-[140px] text-center shadow-sm">
          <p className="text-xs uppercase font-bold text-emerald-600 dark:text-emerald-400 mb-1">Ingresos</p>
          <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">$4,580</p>
        </div>

        {/* Middle: Breakdown */}
        <div className="z-10 flex flex-col gap-4 justify-center">
          <div className="bg-rose-100 dark:bg-rose-900/40 border border-rose-200 dark:border-rose-800/50 p-4 rounded-xl w-[200px] flex justify-between items-center shadow-sm">
             <div>
                <p className="text-xs font-bold text-rose-600 dark:text-rose-400">Gastos Fijos</p>
                <p className="text-base font-bold text-rose-700 dark:text-rose-300">$1,960</p>
             </div>
             <span className="w-3 h-3 rounded-full bg-rose-500"></span>
          </div>
          <div className="bg-amber-100 dark:bg-amber-900/40 border border-amber-200 dark:border-amber-800/50 p-4 rounded-xl w-[200px] flex justify-between items-center shadow-sm">
             <div>
                <p className="text-xs font-bold text-amber-600 dark:text-amber-400">Gastos Variables</p>
                <p className="text-base font-bold text-amber-700 dark:text-amber-300">$1,690</p>
             </div>
             <span className="w-3 h-3 rounded-full bg-amber-500"></span>
          </div>
          <div className="bg-emerald-100 dark:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-800/50 p-4 rounded-xl w-[200px] flex justify-between items-center shadow-sm">
             <div>
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Ahorro</p>
                <p className="text-base font-bold text-emerald-700 dark:text-emerald-300">$930</p>
             </div>
             <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
          </div>
        </div>

        {/* End: Disponible */}
        <div className="z-10 bg-indigo-100 dark:bg-indigo-900/40 border border-indigo-200 dark:border-indigo-800/50 py-6 px-4 rounded-2xl w-[140px] text-center shadow-sm">
          <p className="text-xs uppercase font-bold text-indigo-600 dark:text-indigo-400 mb-1">Disponible</p>
          <p className="text-2xl font-bold text-indigo-700 dark:text-indigo-300">$2,345</p>
        </div>
      </div>
    </CardBox>
  );
};
