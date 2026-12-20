import "server-only";
import { createHash } from "node:crypto";
import { lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { usageLimits } from "@/db/schema";

export const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");

/** Suma un uso y dice si sigue dentro del límite. Es atómico: vale con varias instancias de la app. */
export async function withinLimit(key: string, max: number, windowSeconds: number): Promise<boolean> {
  const resetAt = sql`now() + make_interval(secs => ${windowSeconds})`;
  const [row] = await db()
    .insert(usageLimits)
    .values({ key, count: 1, resetAt })
    .onConflictDoUpdate({
      target: usageLimits.key,
      set: {
        count: sql`case when ${usageLimits.resetAt} < now() then 1 else ${usageLimits.count} + 1 end`,
        resetAt: sql`case when ${usageLimits.resetAt} < now() then ${resetAt} else ${usageLimits.resetAt} end`,
      },
    })
    .returning({ count: usageLimits.count });
  if (Math.random() < 0.01) await db().delete(usageLimits).where(lt(usageLimits.resetAt, sql`now() - interval '1 day'`));
  return row.count <= max;
}
