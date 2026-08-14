import { describe, expect, it } from "vitest";
import { projectSchema } from "@/lib/validation/projects";

describe("projectSchema", () => {
  const valid = {
    client_id: "client-uuid",
    name: "Website Redesign",
    billing_rate: 100,
    status: "active",
  };

  it("accepts a valid project", () => {
    expect(projectSchema.safeParse(valid).success).toBe(true);
  });

  it("accepts archived status", () => {
    expect(projectSchema.safeParse({ ...valid, status: "archived" }).success).toBe(true);
  });

  it("rejects missing client", () => {
    expect(projectSchema.safeParse({ ...valid, client_id: "" }).success).toBe(false);
  });

  it("rejects negative billing rate", () => {
    expect(projectSchema.safeParse({ ...valid, billing_rate: -1 }).success).toBe(false);
  });

  it("rejects unknown status", () => {
    expect(projectSchema.safeParse({ ...valid, status: "paused" }).success).toBe(false);
  });
});
