"use server";

import { z } from "zod";
import { action, UserError } from "../action";
import { billingEnabled, billingUrl, withdraw, WithdrawalClosed } from "../billing";

/** Devuelve la página de Stripe donde pagar o gestionar la suscripción. */
export const openBilling = action(z.object({}), async (_, ctx) => {
  if (!billingEnabled()) throw new UserError("Esta app no tiene suscripciones.");
  return billingUrl(ctx.userId);
}, { readOnlyPlan: true });

/** Desistir de la suscripción dentro de los 14 días, con reembolso. */
export const withdrawSubscription = action(z.object({}), async (_, ctx) => {
  if (!billingEnabled()) throw new UserError("Esta app no tiene suscripciones.");
  try {
    await withdraw(ctx.userId);
  } catch (error) {
    if (error instanceof WithdrawalClosed) throw new UserError("No tienes una suscripción dentro del plazo de 14 días para desistir. Puedes cancelarla cuando quieras.");
    throw error;
  }
}, { readOnlyPlan: true });
