"use client";

import React, { useState } from "react";
import CashFlowOverview from "@/components/finance/dashboard/CashFlowOverview";
import { RecentTransaction } from "@/components/finance/dashboard/RecentTransaction";
import { Footer } from "@/components/finance/dashboard/Footer";
import { TopCards } from "@/components/finance/dashboard/TopCards";
import ProfileWelcome from "@/components/finance/dashboard/ProfileWelcome";
import { useFinanceStore, selectMonthlyStats } from "@/store/useFinanceStore";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Scope } from "@/types/finance";
import { Icon } from "@iconify/react";

const DashboardPage = () => {
  const store = useFinanceStore();
  const [activeScope, setActiveScope] = useState<Scope>(store.settings.defaultScope);

  const { income, expense, balance } = selectMonthlyStats(store, activeScope);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <ProfileWelcome />
        <Tabs value={activeScope} onValueChange={(val) => setActiveScope(val as Scope)}>
          <TabsList className="grid w-full md:w-[200px] grid-cols-2">
            <TabsTrigger value="PERSONAL">Personal</TabsTrigger>
            <TabsTrigger value="BUSINESS">Negocios</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Monthly Summary Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-success/10 border border-success/20 rounded-xl p-4 flex items-center gap-4">
          <div className="p-3 bg-success/20 rounded-lg text-success"><Icon icon="solar:alt-arrow-down-bold" /></div>
          <div><p className="text-xs font-medium text-success uppercase">Ingresos Mes</p><p className="text-xl font-bold">${income.toLocaleString()}</p></div>
        </div>
        <div className="bg-error/10 border border-error/20 rounded-xl p-4 flex items-center gap-4">
          <div className="p-3 bg-error/20 rounded-lg text-error"><Icon icon="solar:alt-arrow-up-bold" /></div>
          <div><p className="text-xs font-medium text-error uppercase">Gastos Mes</p><p className="text-xl font-bold">${expense.toLocaleString()}</p></div>
        </div>
        <div className="bg-primary/10 border border-primary/20 rounded-xl p-4 flex items-center gap-4">
          <div className="p-3 bg-primary/20 rounded-lg text-primary"><Icon icon="solar:dollar-bold" /></div>
          <div><p className="text-xs font-medium text-primary uppercase">Balance Neto</p><p className="text-xl font-bold">${balance.toLocaleString()}</p></div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-12">
          <TopCards />
        </div>
        <div className="lg:col-span-8 col-span-12">
          <CashFlowOverview />
        </div>
        <div className="lg:col-span-4 col-span-12">
          <RecentTransaction />
        </div>
        <div className="col-span-12">
          <Footer />
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
