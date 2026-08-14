import { z } from "zod";

export const clientSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().min(1, "Email is required").email("Enter a valid email"),
  company: z.string().optional(),
  default_rate: z.number().min(0, "Rate cannot be negative"),
});

export type ClientInput = z.infer<typeof clientSchema>;
