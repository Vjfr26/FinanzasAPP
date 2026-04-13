"use client";

import React, { useState } from "react";
import ProfileWelcome from "@/components/finance/dashboard/ProfileWelcome";
import { TopMetrics } from "@/components/finance/dashboard/TopMetrics";
import { AlertsInsightBar } from "@/components/finance/dashboard/AlertsInsightBar";
import { FinancialFlowDiagram } from "@/components/finance/dashboard/FinancialFlowDiagram";
import { AccountsSummaryCard } from "@/components/finance/dashboard/AccountsSummaryCard";
import { ServicesSummary } from "@/components/finance/dashboard/ServicesSummary";
import { UpcomingPayments } from "@/components/finance/dashboard/UpcomingPayments";
import { RecentTransaction } from "@/components/finance/dashboard/RecentTransaction";
import { IntelligentInsights } from "@/components/finance/dashboard/IntelligentInsights";
import { FinancialGoals } from "@/components/finance/dashboard/FinancialGoals";
import { Footer } from "@/components/finance/dashboard/Footer";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Scope } from "@/types/finance";
import { useFinanceStore } from "@/store/useFinanceStore";

const DashboardPage = () => {
  const store = useFinanceStore();
  const [activeScope, setActiveScope] = useState<Scope>(store.settings.defaultScope);

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <ProfileWelcome />
        <Tabs value={activeScope} onValueChange={(val) => setActiveScope(val as Scope)}>
          <TabsList className="grid w-full md:w-[220px] grid-cols-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
            <TabsTrigger value="PERSONAL" className="rounded-md data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 data-[state=active]:shadow-sm text-xs font-semibold">Personal</TabsTrigger>
            <TabsTrigger value="BUSINESS" className="rounded-md data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 data-[state=active]:shadow-sm text-xs font-semibold">Negocios</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Top Metrics - Full Width */}
        <div className="col-span-12">
          <TopMetrics scope={activeScope} />
        </div>

        {/* Alerts Bar - Full Width */}
        <div className="col-span-12">
          <AlertsInsightBar />
        </div>

        {/* Financial Flow & Accounts Row */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
          {/* Sankey / Flow diagram */}
          <FinancialFlowDiagram scope={activeScope} />
          
          {/* Cuentas e Ingresos & Egresos */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <AccountsSummaryCard />
            <ServicesSummary />
          </div>
          
          {/* Recent Transactions Table */}
          <RecentTransaction />
        </div>

        {/* Right Sidebar Column */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
          <UpcomingPayments />
          <IntelligentInsights />
          <FinancialGoals />
        </div>

      </div>

      <Footer />
    </div>
  );
};

export default DashboardPage;
