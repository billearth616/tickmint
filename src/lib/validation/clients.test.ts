import { describe, expect, it } from "vitest";
import { clientSchema } from "@/lib/validation/clients";

describe("clientSchema", () => {
  it("accepts a full client", () => {
    expect(
      clientSchema.safeParse({
        name: "Acme Corp",
        email: "acme@example.com",
        company: "Acme",
        default_rate: 100,
      }).success
    ).toBe(true);
  });

  it("accepts the minimal payload the form submits (rate pre-filled as 0)", () => {
    // The form's defaultValues supply default_rate: 0 and company: "",
    // so a user typing only name + email still produces a valid payload.
    expect(
      clientSchema.safeParse({ name: "Acme", email: "acme@example.com", company: "", default_rate: 0 })
        .success
    ).toBe(true);
  });

  it("requires default_rate (the schema contract — the form always sends it)", () => {
    expect(clientSchema.safeParse({ name: "Acme", email: "acme@example.com" }).success).toBe(false);
  });

  it("rejects missing name", () => {
    expect(clientSchema.safeParse({ email: "acme@example.com" }).success).toBe(false);
  });

  it("rejects invalid email", () => {
    expect(clientSchema.safeParse({ name: "Acme", email: "nope" }).success).toBe(false);
  });

  it("rejects a negative default rate", () => {
    expect(
      clientSchema.safeParse({ name: "Acme", email: "a@b.com", default_rate: -5 }).success
    ).toBe(false);
  });

  it("defaults the currency to USD when omitted", () => {
    const result = clientSchema.safeParse({ name: "Acme", email: "a@b.com", default_rate: 0 });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.currency).toBe("USD");
    }
  });

  it("accepts a supported currency and rejects an unknown one", () => {
    expect(
      clientSchema.safeParse({ name: "Acme", email: "a@b.com", default_rate: 0, currency: "GHS" })
        .success
    ).toBe(true);
    expect(
      clientSchema.safeParse({ name: "Acme", email: "a@b.com", default_rate: 0, currency: "XXX" })
        .success
    ).toBe(false);
  });
});
