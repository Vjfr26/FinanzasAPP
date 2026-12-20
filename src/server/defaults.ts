/** Categorías con las que empieza una cuenta nueva. La persona puede cambiarlas todas. */
export const DEFAULT_CATEGORIES = [
  { kind: "INCOME", name: "Sueldo", icon: "briefcase", color: "#059669" },
  { kind: "INCOME", name: "Ventas y servicios", icon: "store", color: "#0d9488" },
  { kind: "INCOME", name: "Otros ingresos", icon: "plus", color: "#0284c7" },
  { kind: "EXPENSE", name: "Vivienda", icon: "home", color: "#4f46e5" },
  { kind: "EXPENSE", name: "Supermercado", icon: "cart", color: "#16a34a" },
  { kind: "EXPENSE", name: "Restaurantes", icon: "utensils", color: "#ea580c" },
  { kind: "EXPENSE", name: "Transporte", icon: "car", color: "#0891b2" },
  { kind: "EXPENSE", name: "Luz, agua e internet", icon: "bolt", color: "#ca8a04" },
  { kind: "EXPENSE", name: "Suscripciones", icon: "tv", color: "#e11d48" },
  { kind: "EXPENSE", name: "Salud", icon: "heart", color: "#db2777" },
  { kind: "EXPENSE", name: "Ocio", icon: "ticket", color: "#9333ea" },
  { kind: "EXPENSE", name: "Compras", icon: "bag", color: "#7c3aed" },
  { kind: "EXPENSE", name: "Préstamos y deudas", icon: "landmark", color: "#b45309" },
  { kind: "EXPENSE", name: "Impuestos y seguros", icon: "shield", color: "#475569" },
] as const;
