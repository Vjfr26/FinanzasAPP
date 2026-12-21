"use client";

import { createContext, useContext, useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Errores del último envío, por nombre de campo. */
export const FormErrors = createContext<Record<string, string>>({});

const control =
  "h-11 w-full rounded-lg border border-input bg-card px-3 text-base sm:text-sm placeholder:text-muted-foreground/80 aria-invalid:border-red-600 disabled:opacity-60";

interface Common {
  label: string;
  hint?: ReactNode;
  className?: string;
}

function Wrapper({ id, label, hint, error, className, children }: Common & { id: string; error?: string; children: ReactNode }) {
  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      {children}
      {error ? (
        <p id={`${id}-note`} className="text-sm text-error">{error}</p>
      ) : (
        hint && <p id={`${id}-note`} className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

function useField(name: string | undefined, hint: ReactNode) {
  const id = useId();
  const error = useContext(FormErrors)[name ?? ""];
  return { id, error, aria: { id, "aria-invalid": error ? true : undefined, "aria-describedby": error || hint ? `${id}-note` : undefined } as const };
}

export function TextField({ label, hint, className, ...props }: Common & Omit<ComponentProps<"input">, "className">) {
  const { id, error, aria } = useField(props.name, hint);
  return (
    <Wrapper {...{ id, label, hint, error, className }}>
      <input {...aria} {...props} className={cn(control, props.type === "color" && "p-1.5", props.type === "file" && "py-2 file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-2 file:py-1 file:text-sm file:text-foreground")} />
    </Wrapper>
  );
}

/** Importe: teclado numérico en el móvil y coma o punto decimal indistintamente. */
export function MoneyField({ currency, ...props }: Common & Omit<ComponentProps<"input">, "className"> & { currency?: string }) {
  return <TextField inputMode="decimal" autoComplete="off" placeholder="0,00" {...props} label={currency ? `${props.label} (${currency})` : props.label} />;
}

export function SelectField({ label, hint, className, children, ...props }: Common & Omit<ComponentProps<"select">, "className">) {
  const { id, error, aria } = useField(props.name, hint);
  return (
    <Wrapper {...{ id, label, hint, error, className }}>
      <select {...aria} {...props} className={control}>{children}</select>
    </Wrapper>
  );
}

export function TextArea({ label, hint, className, ...props }: Common & Omit<ComponentProps<"textarea">, "className">) {
  const { id, error, aria } = useField(props.name, hint);
  return (
    <Wrapper {...{ id, label, hint, error, className }}>
      <textarea rows={2} {...aria} {...props} className={cn(control, "h-auto py-2")} />
    </Wrapper>
  );
}

export function CheckField({ label, hint, className, ...props }: Common & Omit<ComponentProps<"input">, "className" | "type">) {
  const id = useId();
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <input id={id} type="checkbox" aria-describedby={hint ? `${id}-note` : undefined} {...props} className="mt-0.5 size-5 shrink-0 accent-(--primary)" />
      <div>
        <label htmlFor={id} className="text-sm font-medium">{label}</label>
        {hint && <p id={`${id}-note`} className="text-xs text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}
