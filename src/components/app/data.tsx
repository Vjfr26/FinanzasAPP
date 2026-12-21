"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { AccountType, Currency, Scope } from "@/db/schema";

/** Lo mínimo que necesitan los formularios, cargado una vez por el armazón de la app. */
export interface AppData {
  baseCurrency: Currency;
  today: string;
  accounts: { id: string; name: string; currency: Currency; type: AccountType; scope: Scope; archived: boolean }[];
  categories: { id: string; name: string; kind: "INCOME" | "EXPENSE"; icon: string; color: string }[];
}

const Context = createContext<AppData | null>(null);
export const AppDataProvider = ({ value, children }: { value: AppData; children: ReactNode }) => <Context value={value}>{children}</Context>;

export function useAppData() {
  const data = useContext(Context);
  if (!data) throw new Error("useAppData debe usarse dentro de la app");
  return data;
}
