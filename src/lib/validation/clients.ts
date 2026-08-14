import { z } from "zod";
import { CURRENCY_CODES } from "@/lib/money";

export const clientSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().min(1, "Email is required").email("Enter a valid email"),
  company: z.string().optional(),
  default_rate: z.number().min(0, "Rate cannot be negative"),
  currency: z.enum(CURRENCY_CODES).default("USD"),
});

// The schema's `.default()` on currency makes the input type (what the form
// collects) different from the output type (what safeParse/onSubmit produce,
// with currency guaranteed present) — RHF's resolver is generic over both:
// useForm is typed with the input shape, onSubmit receives the output shape.
export type ClientFormValues = z.input<typeof clientSchema>;
export type ClientInput = z.infer<typeof clientSchema>;
