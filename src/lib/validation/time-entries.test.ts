import { describe, expect, it } from "vitest";
import { timeEntrySchema } from "@/lib/validation/time-entries";

describe("timeEntrySchema", () => {
  const valid = {
    project_id: "project-uuid",
    date: "2026-08-14",
    hours: 2,
    minutes: 30,
    description: "Landing page",
  };

  it("accepts a valid entry", () => {
    expect(timeEntrySchema.safeParse(valid).success).toBe(true);
  });

  it("accepts a minutes-only entry", () => {
    expect(timeEntrySchema.safeParse({ ...valid, hours: 0, minutes: 45 }).success).toBe(true);
  });

  it("rejects zero duration", () => {
    const result = timeEntrySchema.safeParse({ ...valid, hours: 0, minutes: 0 });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("Duration must be greater than zero");
    }
  });

  it("rejects minutes above 59", () => {
    expect(timeEntrySchema.safeParse({ ...valid, minutes: 60 }).success).toBe(false);
  });

  it("rejects negative hours and minutes", () => {
    expect(timeEntrySchema.safeParse({ ...valid, hours: -1 }).success).toBe(false);
    expect(timeEntrySchema.safeParse({ ...valid, minutes: -1 }).success).toBe(false);
  });

  it("rejects more than 24 hours", () => {
    expect(timeEntrySchema.safeParse({ ...valid, hours: 25, minutes: 0 }).success).toBe(false);
  });
});
