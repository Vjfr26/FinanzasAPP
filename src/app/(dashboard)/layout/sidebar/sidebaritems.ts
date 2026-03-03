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
    heading: "Finanzas",
    children: [
      {
        id: "nav_dashboard",
        name: "Dashboard",
        title: "Dashboard",
        icon: "mdi:view-dashboard-outline",
        url: "/overview",
      },
      {
        id: "nav_transactions",
        name: "Transacciones",
        title: "Transacciones",
        icon: "mdi:swap-horizontal",
        url: "/transactions",
      },
      {
        id: "nav_accounts",
        name: "Cuentas",
        title: "Cuentas",
        icon: "mdi:wallet-outline",
        url: "/accounts",
      },
      {
        id: "nav_categories",
        name: "Categorías",
        title: "Categorías",
        icon: "mdi:tag-outline",
        url: "/categories",
      },
    ],
  },
  {
    heading: "Reportes",
    children: [
      {
        id: "nav_reports",
        name: "Reportes",
        title: "Reportes",
        icon: "mdi:file-chart-outline",
        url: "/reports",
      },
      {
        id: "nav_budgets",
        name: "Presupuestos",
        title: "Presupuestos",
        icon: "mdi:calculator-variant-outline",
        url: "/budgets",
      },
    ],
  },
  {
    heading: "Sistema",
    children: [
      {
        id: "nav_settings",
        name: "Settings",
        title: "Settings",
        icon: "mdi:cog-outline",
        url: "/settings",
      },
    ],
  },
];

export default SidebarContent;