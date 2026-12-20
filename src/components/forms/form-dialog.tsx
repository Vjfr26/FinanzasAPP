"use client";

import { LoaderCircle } from "lucide-react";
import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import type { ActionResult } from "@/server/action";
import { FormErrors } from "./fields";

type ServerAction = (input: never) => Promise<ActionResult<unknown>>;

/** Ejecuta una acción del servidor y avisa del resultado. */
export function useAction(action: ServerAction, options: { success?: string; onSuccess?: (data: unknown) => void } = {}) {
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const run = (input: object) =>
    start(async () => {
      let result: ActionResult<unknown>;
      try {
        result = await action(input as never);
      } catch {
        result = { ok: false, error: "No hay conexión con el servidor. Inténtalo de nuevo." };
      }
      if (result.ok) {
        setErrors({});
        if (options.success) toast.success(options.success);
        options.onSuccess?.(result.data);
      } else {
        setErrors(result.fields ?? {});
        toast.error(result.error);
      }
    });
  return { run, pending, errors, clearErrors: () => setErrors({}) };
}

export const readForm = (form: HTMLFormElement) => Object.fromEntries(new FormData(form));

export function SubmitButton({ pending, children, ...props }: ButtonProps & { pending: boolean }) {
  return (
    <Button type="submit" disabled={pending} {...props}>
      {pending && <LoaderCircle className="animate-spin" aria-hidden />}
      {children}
    </Button>
  );
}

export function FormDialog({ title, description, trigger, action, values, success, submitLabel = "Guardar", children }: {
  title: string;
  description?: ReactNode;
  trigger: ReactNode;
  action: ServerAction;
  /** Datos fijos que acompañan al formulario, como el identificador al editar. */
  values?: object;
  success: string;
  submitLabel?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const { run, pending, errors, clearErrors } = useAction(action, { success, onSuccess: () => setOpen(false) });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.stopPropagation();
    run({ ...readForm(event.currentTarget), ...values });
  };
  return (
    <Dialog open={open} onOpenChange={(next) => { setOpen(next); clearErrors(); }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent title={title} description={description}>
        <form onSubmit={submit} noValidate className="space-y-4">
          <FormErrors value={errors}>{children}</FormErrors>
          <div className="flex justify-end gap-2 pt-2">
            <DialogClose asChild><Button variant="outline">Cancelar</Button></DialogClose>
            <SubmitButton pending={pending}>{submitLabel}</SubmitButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Pide confirmación antes de una acción que no se puede deshacer. */
export function ConfirmDialog({ title, description, trigger, action, values, success, confirmLabel = "Eliminar", danger = true }: {
  title: string;
  description: ReactNode;
  trigger: ReactNode;
  action: ServerAction;
  values: object;
  success: string;
  confirmLabel?: string;
  danger?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const { run, pending } = useAction(action, { success, onSuccess: () => setOpen(false) });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent title={title} description={description}>
        <div className="flex justify-end gap-2">
          <DialogClose asChild><Button variant="outline">Cancelar</Button></DialogClose>
          <SubmitButton type="button" pending={pending} variant={danger ? "danger" : "primary"} onClick={() => run(values)}>{confirmLabel}</SubmitButton>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Botón que ejecuta una acción reversible sin preguntar. */
export function ActionButton({ action, values, success, children, ...props }: Omit<ButtonProps, "action"> & { action: ServerAction; values: object; success: string }) {
  const { run, pending } = useAction(action, { success });
  return <SubmitButton type="button" pending={pending} onClick={() => run(values)} {...props}>{children}</SubmitButton>;
}
