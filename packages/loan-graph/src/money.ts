const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export const formatCents = (cents: number) => usd.format(cents / 100);

/** Accepts "9,150", "$9150.00" and similar. Returns null for anything else, including negatives. */
export function parseCents(input: string): number | null {
  const text = input.trim().replace(/^\$\s*/, "");
  if (!/^(\d+|\d{1,3}(,\d{3})+)(\.\d{1,2})?$/.test(text)) return null;
  const cents = Math.round(Number(text.replaceAll(",", "")) * 100);
  // GraphQL Int is 32-bit.
  return cents <= 2_147_483_647 ? cents : null;
}

/** Fixed-rate principal and interest over 30 years, in cents. */
export function monthlyPrincipalAndInterest(amountCents: number, ratePercent: number): number {
  const r = ratePercent / 100 / 12;
  return Math.round((amountCents * r) / (1 - (1 + r) ** -360));
}
