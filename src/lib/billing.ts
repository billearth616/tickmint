// Billing math shared by the invoice preview and the unit tests.
//
// Rounding is per line, matching generate_invoice() in supabase/schema.sql:
//   round((duration_minutes / 60.0) * billing_rate, 2) per line, then summed.
// Keeping the client preview on the same rounding path means the preview
// total always equals the total stored in invoices.total_amount.
export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function lineTotal(durationMinutes: number, billingRate: number): number {
  return roundCurrency((durationMinutes / 60) * billingRate);
}

export function invoiceTotal(lines: { durationMinutes: number; billingRate: number }[]): number {
  return roundCurrency(lines.reduce((sum, line) => sum + lineTotal(line.durationMinutes, line.billingRate), 0));
}
