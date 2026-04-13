"use client";

import { Icon } from "@iconify/react";

export const AlertsInsightBar = () => {
  const alerts = [
    {
      type: "danger",
      title: "3 Suscripciones Duplicadas",
      desc: "Tienes 3 cuentas de Netflix activas",
      icon: "solar:danger-triangle-bold-duotone",
      bgColor: "bg-rose-50 dark:bg-rose-950/30",
      textColor: "text-rose-600 dark:text-rose-400",
      iconColor: "text-rose-500",
    },
    {
      type: "warning",
      title: "Gasto Alto en Comida",
      desc: "Has gastado 18% más que el mes pasado",
      icon: "solar:shield-warning-bold-duotone",
      bgColor: "bg-amber-50 dark:bg-amber-950/30",
      textColor: "text-amber-700 dark:text-amber-500",
      iconColor: "text-amber-500",
    },
    {
      type: "info",
      title: "Próximo Pago: Luz",
      desc: "Vence en 3 días - $65.50",
      icon: "solar:info-circle-bold-duotone",
      bgColor: "bg-blue-50 dark:bg-blue-950/30",
      textColor: "text-blue-700 dark:text-blue-400",
      iconColor: "text-blue-500",
    },
    {
      type: "success",
      title: "Ahorro Potencial",
      desc: "Podrías ahorrar $45/mes cancelando",
      icon: "solar:leaf-bold-duotone",
      bgColor: "bg-emerald-50 dark:bg-emerald-950/30",
      textColor: "text-emerald-700 dark:text-emerald-400",
      iconColor: "text-emerald-500",
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {alerts.map((alert, idx) => (
        <div key={idx} className={`${alert.bgColor} border border-opacity-50 border-${alert.type === 'danger' ? 'rose' : alert.type === 'warning' ? 'amber' : alert.type === 'info' ? 'blue' : 'emerald'}-200 dark:border-opacity-10 rounded-2xl p-4 flex items-center gap-4 cursor-pointer hover:shadow-md transition-shadow`}>
          <div className="shrink-0 pt-0.5">
            <Icon icon={alert.icon} className={`text-3xl ${alert.iconColor}`} />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className={`text-base font-bold truncate ${alert.textColor}`}>{alert.title}</h4>
            <p className="text-sm text-slate-500 dark:text-slate-400 truncate mt-0.5">{alert.desc}</p>
          </div>
          <div>
            <Icon icon="solar:round-alt-arrow-right-bold" className={`text-xl ${alert.iconColor} opacity-50`} />
          </div>
        </div>
      ))}
    </div>
  );
};
