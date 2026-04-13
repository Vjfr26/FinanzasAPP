"use client";

import CardBox from "@/components/finance/common/CardBox";
import { Icon } from "@iconify/react";
import Image from "next/image";

export const AccountsSummaryCard = () => {
  const accounts = [
    { name: "Santander PT", amount: 2450.75, type: "Banco", logo: "solar:banknote-bold" },
    { name: "N26", amount: 1200.00, type: "Banco", logo: "solar:card-bold" },
    { name: "Binance Staking", amount: 340.50, type: "Crypto", logo: "solar:bitcoin-bold" },
  ];

  return (
    <CardBox className="border-none shadow-sm shadow-slate-200/50 dark:shadow-none p-6">
      <div className="flex justify-between items-center mb-8">
        <h4 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-0">Cuentas Conectadas</h4>
        <a href="/accounts" className="text-sm text-indigo-600 dark:text-indigo-400 font-bold hover:underline">Ver Todas</a>
      </div>

      <div className="flex border-b border-slate-100 dark:border-slate-800 mb-6 pb-2">
        <button className="text-sm font-bold text-indigo-600 border-b-2 border-indigo-600 pb-2 px-4">Bancos</button>
        <button className="text-sm font-semibold text-slate-400 hover:text-slate-600 pb-2 px-4">Crypto</button>
        <button className="text-sm font-semibold text-slate-400 hover:text-slate-600 pb-2 px-4">E-Wallets</button>
        <button className="text-sm font-semibold text-slate-400 hover:text-slate-600 pb-2 px-4">Otros</button>
      </div>

      <div className="space-y-4">
        {accounts.map((acc, idx) => (
          <div key={idx} className="flex justify-between items-center group cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 p-3 -mx-3 rounded-xl transition-colors border-b border-slate-50 opacity-95 last:opacity-100 last:border-0 dark:border-slate-800">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center">
                <Icon icon={acc.logo} className="text-2xl text-indigo-600 dark:text-indigo-400" />
              </div>
              <div>
                <p className="text-base font-bold text-slate-800 dark:text-slate-200">{acc.name}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">{acc.type}</p>
              </div>
            </div>
            <div className="text-right flex items-center gap-2">
              <p className="text-base font-bold text-slate-800 dark:text-slate-200">
                ${acc.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
              <Icon icon="solar:alt-arrow-right-linear" className="text-xl text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>
        ))}
      </div>

      <button className="w-full mt-8 py-3 border border-dashed border-indigo-300 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 rounded-xl text-sm font-bold hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors flex justify-center items-center gap-2">
        <Icon icon="solar:add-circle-bold" className="text-xl" /> Agregar Cuenta
      </button>
    </CardBox>
  );
};
