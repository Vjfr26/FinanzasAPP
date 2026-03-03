"use client";

import CardBox from "@/components/finance/common/CardBox";
import { useFinanceStore } from "@/store/useFinanceStore";
import { format } from "date-fns";

export const RecentTransaction = () => {
  const { transactions } = useFinanceStore();

  // Take last 5 transactions
  const latestTransactions = transactions.slice(0, 5);

  return (
    <CardBox className="h-full w-full">
      <div className="flex flex-col mb-6">
        <h5 className="text-lg font-bold">Transacciones Recientes</h5>
        <p className="text-sm text-muted-foreground">Últimos movimientos registrados</p>
      </div>
      <div className="mt-4">
        {latestTransactions.map((item, index) => (
          <div key={item.id} className="flex gap-x-4 mb-1">
            <div className="w-20 text-end">
              <span className="text-xs font-medium text-muted-foreground">
                {format(new Date(item.date), "HH:mm")}
              </span>
            </div>
            <div
              className={`relative ${index === latestTransactions.length - 1 ? "" : "after:absolute after:top-6 after:bottom-0 after:start-3 after:w-px after:bg-border"
                }`}
            >
              <div className="relative z-1 w-6 h-6 flex justify-center items-center">
                <div
                  className={`h-2 w-2 rounded-full bg-transparent border-2 ${item.type === 'INCOME' ? 'border-success' : 'border-error'}`}
                ></div>
              </div>
            </div>
            <div className="flex-1 pb-6">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-semibold">{item.description}</p>
                  <p className="text-[10px] text-muted-foreground uppercase">{format(new Date(item.date), "dd MMM")}</p>
                </div>
                <span className={`text-sm font-bold ${item.type === 'INCOME' ? 'text-success' : 'text-error'}`}>
                  {item.type === 'INCOME' ? '+' : '-'}${item.amount.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        ))}
        {latestTransactions.length === 0 && (
          <p className="text-center text-muted-foreground py-10">Sin transacciones recientes.</p>
        )}
      </div>
    </CardBox>
  );
};
