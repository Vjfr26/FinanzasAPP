"use client";

import { useFinanceStore, selectMonthlyStats } from "@/store/useFinanceStore";
import { Scope } from "@/types/finance";
import { Icon } from "@iconify/react";
import CardBox from "@/components/finance/common/CardBox";

export const TopMetrics = ({ scope }: { scope: Scope }) => {
  const store = useFinanceStore();
  const { income, expense, balance } = selectMonthlyStats(store, scope);
  
  // Calculate a fake total debt for visual completeness matching the mockup
  const totalDebt = 18200; 
  
  const metrics = [
    {
      title: "Total Ingresos",
      amount: income,
      trend: "+12.5%",
      isPositive: true,
      icon: "solar:graph-up-bold-duotone",
      bgColor: "bg-emerald-50 dark:bg-emerald-950/30",
      textColor: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-100 dark:bg-emerald-900/50",
    },
    {
      title: "Total Egresos",
      amount: expense,
      trend: "+8.2%", // Increased expenses could be negative, so red
      isPositive: false,
      icon: "solar:trash-bin-trash-bold-duotone",
      bgColor: "bg-rose-50 dark:bg-rose-950/30",
      textColor: "text-rose-600 dark:text-rose-400",
      iconBg: "bg-rose-100 dark:bg-rose-900/50",
    },
    {
      title: "Cash Disponible",
      amount: balance,
      subtitle: "Después de obligaciones",
      icon: "solar:wallet-money-bold-duotone",
      bgColor: "bg-blue-50 dark:bg-blue-950/30",
      textColor: "text-blue-600 dark:text-blue-400",
      iconBg: "bg-blue-100 dark:bg-blue-900/50",
    },
    {
      title: "Patrimonio Neto",
      amount: 24850.75, // Static for mockup
      subtitle: "Activos - Pasivos",
      icon: "solar:chart-square-bold-duotone",
      bgColor: "bg-indigo-50 dark:bg-indigo-950/30",
      textColor: "text-indigo-600 dark:text-indigo-400",
      iconBg: "bg-indigo-100 dark:bg-indigo-900/50",
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {metrics.map((metric, idx) => (
        <CardBox key={idx} className="border-none shadow-sm shadow-slate-200/50 dark:shadow-none hover:-translate-y-1 transition-transform">
          <div className="flex justify-between items-start pt-2 px-1">
            <div>
              <p className="text-base font-semibold text-slate-500 dark:text-slate-400 mb-2">{metric.title}</p>
              <h3 className="text-[28px] leading-none font-bold text-slate-800 dark:text-slate-100 mb-2">
                ${metric.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h3>
              {metric.trend ? (
                <div className="flex items-center gap-1.5 mt-2">
                  <span className={`text-sm font-bold ${metric.isPositive ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {metric.trend}
                  </span>
                  <span className="text-sm text-slate-400">vs mes pasado</span>
                </div>
              ) : (
                <p className="text-sm text-slate-400 mt-2">{metric.subtitle}</p>
              )}
            </div>
            <div className={`w-12 h-12 flex items-center justify-center rounded-2xl ${metric.iconBg}`}>
              <Icon icon={metric.icon} className={`text-2xl ${metric.textColor}`} />
            </div>
          </div>
        </CardBox>
      ))}
    </div>
  );
};
