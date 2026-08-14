import { describe, expect, it } from "vitest";
import { invoiceTotal, lineTotal, roundCurrency } from "@/lib/billing";

// These tests pin the client preview math to generate_invoice() in
// supabase/schema.sql: round((duration_minutes / 60.0) * billing_rate, 2)
// per line, then sum. If either side changes, these tests must change too.
describe("lineTotal", () => {
  it("computes hours × rate", () => {
    expect(lineTotal(150, 100)).toBe(250);
    expect(lineTotal(60, 60)).toBe(60);
  });

  it("handles zero duration and zero rate", () => {
    expect(lineTotal(0, 100)).toBe(0);
    expect(lineTotal(120, 0)).toBe(0);
  });

  it("rounds to 2 decimals per line", () => {
    expect(lineTotal(1, 100)).toBe(1.67); // 1.6666...
    expect(lineTotal(61, 33.34)).toBe(33.9); // 33.8956...
  });
});

describe("invoiceTotal", () => {
  it("sums per-line rounded totals", () => {
    expect(
      invoiceTotal([
        { durationMinutes: 150, billingRate:100 },
        { durationMinutes: 60, billingRate: 60 },
      ])
    ).toBe(310);
  });

  it("matches the DB's per-line rounding, not round-after-sum", () => {
    // Two 1-minute entries @ $100/h: 1.67 + 1.67 = 3.34 per the DB.
    // A naive sum-then-round would give 3.33.
    expect(
      invoiceTotal([
        { durationMinutes: 1, billingRate: 100 },
        { durationMinutes: 1, billingRate: 100 },
      ])
    ).toBe(3.34);
  });

  it("is zero for an empty selection", () => {
    expect(invoiceTotal([])).toBe(0);
  });
});

describe("roundCurrency", () => {
  it("avoids float noise (0.1 + 0.2 style errors)", () => {
    expect(roundCurrency(0.1 + 0.2)).toBe(0.3);
  });
});
