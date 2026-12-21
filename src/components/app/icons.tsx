import {
  Baby, BookOpen, BriefcaseBusiness, Car, Dumbbell, Gift, HeartPulse, House, Landmark, PawPrint, Plane, Plus, Phone, ShieldCheck, ShoppingBag, ShoppingCart,
  Store, Tag, Ticket, Tv, Utensils, Wrench, Zap, type LucideIcon,
} from "lucide-react";

/** Iconos que se pueden elegir para una categoría. La clave es lo que se guarda en la base de datos. */
export const CATEGORY_ICONS: Record<string, { label: string; icon: LucideIcon }> = {
  tag: { label: "Etiqueta", icon: Tag },
  cart: { label: "Carrito", icon: ShoppingCart },
  home: { label: "Casa", icon: House },
  utensils: { label: "Comida", icon: Utensils },
  car: { label: "Coche", icon: Car },
  bolt: { label: "Energía", icon: Zap },
  tv: { label: "Televisión", icon: Tv },
  phone: { label: "Teléfono", icon: Phone },
  heart: { label: "Salud", icon: HeartPulse },
  ticket: { label: "Ocio", icon: Ticket },
  bag: { label: "Compras", icon: ShoppingBag },
  plane: { label: "Viajes", icon: Plane },
  gift: { label: "Regalos", icon: Gift },
  book: { label: "Educación", icon: BookOpen },
  baby: { label: "Hijos", icon: Baby },
  paw: { label: "Mascotas", icon: PawPrint },
  gym: { label: "Deporte", icon: Dumbbell },
  wrench: { label: "Reparaciones", icon: Wrench },
  landmark: { label: "Banco", icon: Landmark },
  shield: { label: "Seguros", icon: ShieldCheck },
  briefcase: { label: "Trabajo", icon: BriefcaseBusiness },
  store: { label: "Negocio", icon: Store },
  plus: { label: "Otros", icon: Plus },
};

export function CategoryIcon({ icon, color, size = "md" }: { icon: string; color: string; size?: "sm" | "md" }) {
  const Icon = CATEGORY_ICONS[icon]?.icon ?? Tag;
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-lg text-white ${size === "sm" ? "size-7 [&_svg]:size-3.5" : "size-9 [&_svg]:size-4.5"}`} style={{ backgroundColor: color }}>
      <Icon />
    </span>
  );
}
