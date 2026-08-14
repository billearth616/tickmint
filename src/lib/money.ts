// Currency codes supported across the app (client form, invoice snapshots).
export const CURRENCY_CODES = [
  "USD",
  "EUR",
  "GBP",
  "GHS",
  "NGN",
  "ZAR",
  "KES",
  "CAD",
  "AUD",
  "JPY",
  "INR",
  "CHF",
] as const;

export type CurrencyCode = (typeof CURRENCY_CODES)[number];

// Intl.NumberFormat instances are expensive to construct — cache per currency.
const formatters = new Map<string, Intl.NumberFormat>();

export function formatMoney(amount: number, currency: string): string {
  let formatter = formatters.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    formatters.set(currency, formatter);
  }
  return formatter.format(amount);
}
