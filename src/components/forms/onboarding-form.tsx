"use client";

import { useRouter } from "next/navigation";
import { useSyncExternalStore, type FormEvent } from "react";
import type { Currency } from "@/db/schema";
import { CURRENCIES } from "@/lib/finance/money";
import { completeOnboarding } from "@/server/actions/settings";
import { FormErrors, MoneyField, SelectField, TextField } from "./fields";
import { readForm, SubmitButton, useAction } from "./form-dialog";

const detected = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Lisbon";

export function TimeZoneField({ defaultValue }: { defaultValue?: string }) {
  // La zona del navegador solo se conoce en el cliente; el servidor pinta un valor neutro.
  const zone = useSyncExternalStore(() => () => {}, detected, () => "Europe/Lisbon");
  const value = defaultValue ?? zone;
  const zones = [...new Set([value, ...Intl.supportedValuesOf("timeZone")])].sort();
  return (
    <SelectField key={value} name="timeZone" label="Zona horaria" hint="Decide cuándo empieza un día nuevo." defaultValue={value} suppressHydrationWarning>
      {zones.map((z) => <option key={z} value={z}>{z.replaceAll("_", " ")}</option>)}
    </SelectField>
  );
}

export const CurrencyOptions = () => (Object.keys(CURRENCIES) as Currency[]).map((c) => <option key={c} value={c}>{CURRENCIES[c]}</option>);

export function OnboardingForm() {
  const router = useRouter();
  const { run, pending, errors } = useAction(completeOnboarding, { success: "¡Todo listo!", onSuccess: () => router.push("/overview") });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    run(readForm(event.currentTarget));
  };
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormErrors value={errors}>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField name="baseCurrency" label="Tu moneda principal" defaultValue="EUR" hint="Los totales se muestran en ella."><CurrencyOptions /></SelectField>
          <TimeZoneField />
        </div>
        <hr />
        <TextField name="accountName" label="Tu primera cuenta" placeholder="Ej. Banco principal" defaultValue="Banco principal" maxLength={80} />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField name="accountType" label="Tipo" defaultValue="BANK"><option value="BANK">Banco</option><option value="CASH">Efectivo</option><option value="SAVINGS">Ahorro</option></SelectField>
          <MoneyField name="balance" label="¿Cuánto hay ahora mismo?" defaultValue="0,00" />
        </div>
      </FormErrors>
      <SubmitButton pending={pending} className="w-full">Empezar</SubmitButton>
    </form>
  );
}
