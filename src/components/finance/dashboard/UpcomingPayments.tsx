"use client";

import CardBox from "@/components/finance/common/CardBox";
import { Icon } from "@iconify/react";

export const UpcomingPayments = () => {
  const obligations = [
    { name: "Luz", time: "Vence en 3 días", amount: 65.50, icon: "solar:lightbulb-bold-duotone", color: "text-amber-500", bg: "bg-amber-100 dark:bg-amber-900/30" },
    { name: "Netflix", time: "Vence en 5 días", amount: 12.99, icon: "solar:play-bold-duotone", color: "text-rose-500", bg: "bg-rose-100 dark:bg-rose-900/30" },
    { name: "Préstamo Coche", time: "Vence en 10 días", amount: 350.00, icon: "solar:bus-bold-duotone", color: "text-blue-500", bg: "bg-blue-100 dark:bg-blue-900/30" },
  ];

  const total = obligations.reduce((acc, curr) => acc + curr.amount, 0);

  return (
    <CardBox className="border-none shadow-sm shadow-slate-200/50 dark:shadow-none p-6">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h4 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-0">Obligaciones del Mes</h4>
          <p className="text-sm text-slate-500 mt-1">Total: <span className="font-bold text-slate-800 dark:text-slate-200">${total.toLocaleString(undefined, {minimumFractionDigits: 2})}</span></p>
        </div>
        <a href="#" className="flex items-center gap-1.5 text-sm text-indigo-600 dark:text-indigo-400 font-bold hover:underline">
          <Icon icon="solar:calendar-date-bold" /> Calendario
        </a>
      </div>

      <div className="space-y-4">
        {obligations.map((item, idx) => (
          <div key={idx} className="flex justify-between items-center bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${item.bg}`}>
                <Icon icon={item.icon} className={`text-3xl ${item.color}`} />
              </div>
              <div>
                <p className="text-base font-bold text-slate-800 dark:text-slate-200 mb-0.5">{item.name}</p>
                <p className="text-sm font-medium text-slate-500">{item.time}</p>
              </div>
            </div>
            <button className="bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 px-5 py-2 rounded-lg text-sm font-bold hover:bg-indigo-200 transition-colors">
              Pagar
            </button>
          </div>
        ))}
      </div>

      <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800">
        <a href="#" className="text-base font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-2">
          Ver Todas las Obligaciones <Icon icon="solar:arrow-right-linear" className="text-lg" />
        </a>
      </div>
    </CardBox>
  );
};
