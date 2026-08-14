import { z } from "zod";

export const projectSchema = z.object({
  client_id: z.string().min(1, "Client is required"),
  name: z.string().min(1, "Name is required"),
  billing_rate: z.number().min(0, "Rate cannot be negative"),
  status: z.enum(["active", "archived"]),
});

export type ProjectInput = z.infer<typeof projectSchema>;
