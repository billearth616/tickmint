import { z } from "zod";

// Duration rules mirror timeEntrySchema: whole hours (0-24) and minutes
// (0-59), with the pair required to be greater than zero.
export const timerStopSchema = z
  .object({
    timerId: z.string().min(1, "Timer is required"),
    hours: z.number().int().min(0).max(24),
    minutes: z.number().int().min(0).max(59),
    description: z.string().optional(),
  })
  .refine((v) => v.hours * 60 + v.minutes > 0, {
    message: "Duration must be greater than zero",
    path: ["minutes"],
  });

export type TimerStopInput = z.infer<typeof timerStopSchema>;
