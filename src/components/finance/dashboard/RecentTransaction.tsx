"use client";

import CardBox from "@/components/finance/common/CardBox";
import { Icon } from "@iconify/react";

export const RecentTransaction = () => {
  const transactions = [
    {
      id: 1,
      name: "Supermercado",
      desc: "Gastos Variables • Tarjeta",
      date: "Hoy",
      day: "Hoy",
      amount: 85.00,
      type: "EXPENSE",
      icon: "solar:cart-large-bold-duotone",
      bg: "bg-purple-100 dark:bg-purple-900/30",
      color: "text-purple-600"
    },
    {
      id: 2,
      name: "Salario - Empresa",
      desc: "Salario • Santander",
      date: "Ayer",
      day: "Ayer",
      amount: 2500.00,
      type: "INCOME",
      icon: "solar:wad-of-money-bold-duotone",
      bg: "bg-emerald-100 dark:bg-emerald-900/30",
      color: "text-emerald-600"
    },
    {
      id: 3,
      name: "Netflix",
      desc: "Suscripciones • N26",
      date: "22 Abr",
      day: "22",
      month: "Abr",
      amount: 12.99,
      type: "EXPENSE",
      icon: "solar:play-bold-duotone",
      bg: "bg-rose-100 dark:bg-rose-900/30",
      color: "text-rose-600"
    },
    {
      id: 4,
      name: "Binance Staking",
      desc: "Inversión • Binance",
      date: "20 Abr",
      day: "20",
      month: "Abr",
      amount: 50.00,
      type: "INCOME",
      icon: "solar:bitcoin-bold-duotone",
      bg: "bg-amber-100 dark:bg-amber-900/30",
      color: "text-amber-600"
    },
    {
      id: 5,
      name: "Luz",
      desc: "Servicios • Santander",
      date: "18 Abr",
      day: "18",
      month: "Abr",
      amount: 85.50,
      type: "EXPENSE",
      icon: "solar:lightbulb-bold-duotone",
      bg: "bg-amber-100 dark:bg-amber-900/30",
      color: "text-amber-500"
    }
  ];

  return (
    <CardBox className="h-full w-full border-none shadow-sm shadow-slate-200/50 dark:shadow-none p-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <h5 className="text-xl font-bold text-slate-800 dark:text-slate-100">Transacciones Recientes</h5>
        <a href="/transactions" className="text-sm text-indigo-600 dark:text-indigo-400 font-bold hover:underline">Ver Todas</a>
      </div>

      <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
        <div className="flex border-b border-slate-100 dark:border-slate-800 pb-2">
          <button className="text-sm font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-900/30 px-4 py-1.5 rounded-md">Todas</button>
          <button className="text-sm font-semibold text-slate-500 hover:text-slate-700 px-4 py-1.5">Ingresos</button>
          <button className="text-sm font-semibold text-slate-500 hover:text-slate-700 px-4 py-1.5">Egresos</button>
        </div>
        <div className="relative">
          <Icon icon="solar:magnifer-linear" className="absolute left-3 top-2.5 text-slate-400 text-lg" />
          <input 
            type="text" 
            placeholder="Buscar..." 
            className="text-sm bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-lg pl-10 pr-4 py-2 focus:outline-none focus:border-indigo-400 w-full sm:w-auto"
          />
        </div>
      </div>

      <div className="space-y-2">
        {transactions.map((item) => (
          <div key={item.id} className="flex items-center gap-5 group cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 p-3 -mx-3 rounded-xl transition-colors border-b border-slate-50 dark:border-slate-800/30 last:border-0">
            
            {/* Date block */}
            <div className="w-12 text-center shrink-0">
              {item.month ? (
                 <>
                   <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{item.day}</p>
                   <p className="text-xs text-slate-500">{item.month}</p>
                 </>
              ) : (
                <p className="text-xs font-bold text-slate-500 uppercase">{item.day}</p>
              )}
            </div>

            {/* Icon icon */}
            <div className={`w-12 h-12 rounded-full flex justify-center items-center shrink-0 ${item.bg}`}>
               <Icon icon={item.icon} className={`text-2xl ${item.color}`} />
            </div>
            
            {/* Description */}
            <div className="flex-1 pb-1">
               <p className="text-base font-bold text-slate-800 dark:text-slate-200">{item.name}</p>
               <p className="text-sm text-slate-500 mt-0.5">{item.desc}</p>
            </div>
            
            {/* Amount */}
            <div className="text-right">
              <span className={`text-base font-bold ${item.type === 'INCOME' ? 'text-emerald-500' : 'text-rose-500'}`}>
                {item.type === 'INCOME' ? '+' : '-'}${item.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}
              </span>
            </div>
          </div>
        ))}
      </div>
    </CardBox>
  );
};
