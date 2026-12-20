"use server";

import { z } from "zod";
import { action, UserError } from "../action";
import { billingEnabled, billingUrl } from "../billing";

/** Devuelve la página de Stripe donde pagar o gestionar la suscripción. */
export const openBilling = action(z.object({}), async (_, ctx) => {
  if (!billingEnabled()) throw new UserError("Esta app no tiene suscripciones.");
  return billingUrl(ctx.userId);
}, { readOnlyPlan: true });
