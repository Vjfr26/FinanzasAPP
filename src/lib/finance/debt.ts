/** Intereses de un mes, en céntimos. `rateBps` es el interés anual en centésimas de punto. */
export const monthlyInterest = (balanceCents: number, rateBps: number) => Math.round((balanceCents * rateBps) / 10_000 / 12);

/** Cuántas cuotas quedan y cuántos intereses se pagarán. null = la cuota no cubre ni los intereses. */
export function projectDebt(balanceCents: number, rateBps: number, installmentCents: number): { months: number; interestCents: number } | null {
  let balance = balanceCents;
  let months = 0;
  let interestCents = 0;
  while (balance > 0) {
    const interest = monthlyInterest(balance, rateBps);
    if (installmentCents <= interest || months >= 1200) return null;
    interestCents += interest;
    balance = Math.max(0, balance + interest - installmentCents);
    months++;
  }
  return { months, interestCents };
}
