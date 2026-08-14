import { describe, expect, it } from "vitest";
import { timerStopSchema } from "@/lib/validation/timer";

describe("timerStopSchema", () => {
  const valid = {
    timerId: "timer-uuid",
    hours: 1,
    minutes: 30,
    description: "Debugging the login flow",
  };

  it("accepts a valid stop", () => {
    expect(timerStopSchema.safeParse(valid).success).toBe(true);
  });

  it("accepts a minutes-only session", () => {
    expect(timerStopSchema.safeParse({ ...valid, hours: 0, minutes: 45 }).success).toBe(true);
  });

  it("accepts no description", () => {
    expect(timerStopSchema.safeParse({ timerId: "t", hours: 0, minutes: 1 }).success).toBe(true);
  });

  it("rejects zero duration", () => {
    const result = timerStopSchema.safeParse({ ...valid, hours: 0, minutes: 0 });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("Duration must be greater than zero");
    }
  });

  it("rejects minutes above 59 and negative hours", () => {
    expect(timerStopSchema.safeParse({ ...valid, minutes: 60 }).success).toBe(false);
    expect(timerStopSchema.safeParse({ ...valid, hours: -1 }).success).toBe(false);
  });

  it("rejects more than 24 hours", () => {
    expect(timerStopSchema.safeParse({ ...valid, hours: 25, minutes: 0 }).success).toBe(false);
  });
});
