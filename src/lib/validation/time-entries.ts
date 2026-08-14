import { z } from "zod";

export const timeEntrySchema = z.object({
  project_id: z.string().min(1, "Project is required"),
  date: z.string().min(1, "Date is required"),
  hours: z.number().int().min(0).max(24),
  minutes: z.number().int().min(0).max(59),
  description: z.string().optional(),
}).refine((v) => v.hours * 60 + v.minutes > 0, {
  message: "Duration must be greater than zero",
  path: ["minutes"],
});

export type TimeEntryInput = z.infer<typeof timeEntrySchema>;
