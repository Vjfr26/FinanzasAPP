import "server-only";
import { and, eq, isNotNull, isNull, lt, or } from "drizzle-orm";
import { db } from "@/db";
import { settings, user } from "@/db/schema";
import { env } from "@/lib/env";
import { addDays, formatDay, relativeDay, today, type Day } from "@/lib/finance/dates";
import { formatMoney } from "@/lib/finance/money";
import { sendMail } from "@/lib/mail";
import { getUpcoming, type Upcoming } from "./queries";

const FROM_HOUR = 8;
const MAX_LINES = 20;

/** Hay que escribir si algo vence dentro de 3 días, hoy, o venció ayer. El resto de días no se molesta. */
export function worthWriting(items: Pick<Upcoming, "date">[], day: Day): boolean {
  const key = new Set([addDays(day, 3), day, addDays(day, -1)]);
  return items.some((item) => key.has(item.date));
}

const hourIn = (timeZone: string, now: Date) => Number(new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", hourCycle: "h23" }).format(now));

type Person = { userId: string; email: string; timeZone: string; baseCurrency: typeof settings.$inferSelect.baseCurrency; lastReminderOn: Day | null };

async function remind(person: Person, day: Day): Promise<boolean> {
  const mine = eq(settings.userId, person.userId);
  // Reservar el día antes de enviar evita correos repetidos aunque haya varias instancias de la app.
  const [claimed] = await db().update(settings).set({ lastReminderOn: day }).where(and(mine, or(isNull(settings.lastReminderOn), lt(settings.lastReminderOn, day)))).returning({ userId: settings.userId });
  if (!claimed) return false;
  try {
    const items = (await getUpcoming({ userId: person.userId, baseCurrency: person.baseCurrency, timeZone: person.timeZone, today: day, onboarded: true }, 3)).filter((i) => i.kind === "EXPENSE");
    if (!worthWriting(items, day)) return false;
    const lines = items.slice(0, MAX_LINES).map((i) => `${i.title}: ${formatMoney(i.cents, i.currency)}, ${i.date < day ? "venció" : "vence"} el ${formatDay(i.date)} (${relativeDay(i.date, day)})`);
    if (items.length > MAX_LINES) lines.push(`Y ${items.length - MAX_LINES} más.`);
    await sendMail(person.email, items.length === 1 ? "Tienes un pago cerca" : `Tienes ${items.length} pagos cerca`, "Esto es lo que vence en los próximos días o sigue sin pagar:", { label: "Ver en FinanzasAPP", url: `${env().APP_URL}/overview` }, {
      lines,
      footer: "Recibes este correo porque activaste los avisos. Puedes quitarlos en Configuración.",
    });
    return true;
  } catch (error) {
    await db().update(settings).set({ lastReminderOn: person.lastReminderOn }).where(mine); // se reintentará
    throw error;
  }
}

/** Envía los avisos de vencimiento pendientes, como mucho uno al día por persona y nunca de madrugada. */
export async function sendDueReminders(now = new Date()): Promise<number> {
  const people = await db()
    .select({ userId: settings.userId, email: user.email, timeZone: settings.timeZone, baseCurrency: settings.baseCurrency, lastReminderOn: settings.lastReminderOn })
    .from(settings)
    .innerJoin(user, eq(user.id, settings.userId))
    .where(and(eq(settings.emailReminders, true), isNotNull(settings.onboardedAt), eq(user.emailVerified, true)));
  let sent = 0;
  for (const person of people) {
    const day = today(person.timeZone, now);
    if (hourIn(person.timeZone, now) < FROM_HOUR || (person.lastReminderOn && person.lastReminderOn >= day)) continue;
    try {
      if (await remind(person, day)) sent++;
    } catch (error) {
      console.error("No se ha podido enviar un aviso por correo:", error);
    }
  }
  return sent;
}

/** Revisa los avisos cada media hora mientras la app está en marcha. */
export function startReminders() {
  const run = () => void sendDueReminders().catch((error) => console.error("Avisos por correo:", error));
  setTimeout(run, 60_000).unref();
  setInterval(run, 30 * 60_000).unref();
}
