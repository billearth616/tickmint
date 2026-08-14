import { describe, expect, it } from "vitest";
import { formatMoney } from "@/lib/money";

describe("formatMoney", () => {
  it("formats USD with two decimals", () => {
    expect(formatMoney(1234.5, "USD")).toBe("$1,234.50");
  });

  it("formats whole amounts with trailing zeros", () => {
    expect(formatMoney(260, "USD")).toBe("$260.00");
  });

  it("formats non-dollar currencies with their symbol", () => {
    expect(formatMoney(500, "EUR")).toBe("€500.00");
    expect(formatMoney(500, "GHS")).toContain("500.00");
    expect(formatMoney(500, "GBP")).toBe("£500.00");
  });

  it("handles zero and negative amounts", () => {
    expect(formatMoney(0, "USD")).toBe("$0.00");
    expect(formatMoney(-12.34, "USD")).toBe("-$12.34");
  });
});
