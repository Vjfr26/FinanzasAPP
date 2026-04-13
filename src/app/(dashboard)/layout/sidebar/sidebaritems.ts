export interface ChildItem {
  id: string;
  name: string;
  title: string;
  icon: string;
  url: string;
  children?: ChildItem[];
}

export interface MenuItem {
  heading?: string;
  children?: ChildItem[];
}

// sidebaritems.ts
const SidebarContent: MenuItem[] = [
  {
    heading: "Módulos",
    children: [
      {
        id: "nav_dashboard",
        name: "Dashboard",
        title: "Dashboard",
        icon: "solar:widget-add-linear",
        url: "/overview",
      },
      {
        id: "nav_accounts",
        name: "Cuentas e Ingresos",
        title: "Cuentas e Ingresos",
        icon: "solar:wallet-money-linear",
        url: "/accounts",
      },
      {
        id: "nav_services",
        name: "Egresos y Servicios",
        title: "Egresos y Servicios",
        icon: "solar:bill-list-linear",
        url: "/servicios",
      },
      {
        id: "nav_debts",
        name: "Préstamos y Deudas",
        title: "Préstamos y Deudas",
        icon: "solar:card-send-linear",
        url: "/debts",
      },
      {
        id: "nav_transactions",
        name: "Transacciones",
        title: "Transacciones",
        icon: "solar:sort-from-bottom-to-top-linear",
        url: "/transactions",
      },
      {
        id: "nav_budgets",
        name: "Presupuestos",
        title: "Presupuestos",
        icon: "solar:pie-chart-2-linear",
        url: "/budgets",
      },
      {
        id: "nav_goals",
        name: "Metas Financieras",
        title: "Metas Financieras",
        icon: "solar:target-linear",
        url: "/goals",
      },
      {
        id: "nav_reports",
        name: "Reportes e Insights",
        title: "Reportes e Insights",
        icon: "solar:chart-square-linear",
        url: "/reports",
      },
      {
        id: "nav_settings",
        name: "Configuración",
        title: "Configuración",
        icon: "solar:settings-linear",
        url: "/settings",
      },
    ],
  },
];

export default SidebarContent;