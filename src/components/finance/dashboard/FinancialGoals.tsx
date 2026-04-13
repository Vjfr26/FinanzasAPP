"use client";

import CardBox from "@/components/finance/common/CardBox";
import { Icon } from "@iconify/react";

export const FinancialGoals = () => {
  const goals = [
    { name: "Viaje a Japón", current: 1200, target: 3000, icon: "solar:plane-bold-duotone", color: "text-blue-500", bg: "bg-blue-100 dark:bg-blue-900/30", barColor: "bg-blue-500" },
    { name: "Fondo Emergencia", current: 5500, target: 10000, icon: "solar:shield-check-bold-duotone", color: "text-emerald-500", bg: "bg-emerald-100 dark:bg-emerald-900/30", barColor: "bg-emerald-500" },
  ];

  return (
    <CardBox className="border-none shadow-sm shadow-slate-200/50 dark:shadow-none p-6">
      <div className="flex justify-between items-center mb-8">
        <h4 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-0">Metas</h4>
        <a href="/goals" className="text-sm text-indigo-600 dark:text-indigo-400 font-bold hover:underline">Ver Todas</a>
      </div>

      <div className="space-y-8">
        {goals.map((goal, idx) => {
          const percentage = Math.round((goal.current / goal.target) * 100);
          return (
            <div key={idx}>
              <div className="flex justify-between items-center mb-3">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${goal.bg}`}>
                    <Icon icon={goal.icon} className={`text-2xl ${goal.color}`} />
                  </div>
                  <div>
                    <p className="text-base font-bold text-slate-800 dark:text-slate-200">{goal.name}</p>
                    <p className="text-xs uppercase font-bold text-slate-500 mt-0.5">
                      <span className="text-slate-700 dark:text-slate-300">€{goal.current.toLocaleString()}</span> / €{goal.target.toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="text-sm font-bold text-slate-500">{percentage}%</div>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5">
                <div className={`${goal.barColor} h-2.5 rounded-full`} style={{ width: `${percentage}%` }}></div>
              </div>
            </div>
          );
        })}
      </div>

      <button className="w-full mt-8 py-3 border border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 rounded-xl text-sm font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex justify-center items-center gap-2">
        <Icon icon="solar:add-circle-bold" className="text-xl" /> Nueva Meta
      </button>
    </CardBox>
  );
};
