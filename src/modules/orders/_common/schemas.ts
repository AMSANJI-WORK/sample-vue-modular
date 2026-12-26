import { z } from "zod";
import { statusSchema, roleSchema } from "../../../lib/contracts";
const event = z.object({
  role: roleSchema,
  status: statusSchema,
  reason: z.string(),
  at: z.string().datetime(),
});
export const orderSchema = z.object({
  id: z.string().regex(/^EX-\d{4}$/),
  customer: z.string().min(1),
  city: z.string(),
  total: z.number().int().positive(),
  days: z.number().int().positive(),
  status: statusSchema,
  version: z.number().int().positive(),
  history: z.array(event),
});
export type Order = z.infer<typeof orderSchema>;
export const resultSchema = z.object({
  items: z.array(orderSchema),
  pages: z.number().int().positive(),
  count: z.number().int().nonnegative(),
  counts: z.record(statusSchema, z.number().int().nonnegative()),
});
export const filterSchema = z.object({
  status: statusSchema.or(z.literal("all")).catch("all"),
  q: z.string().trim().max(64).catch(""),
  page: z.coerce.number().int().positive().max(999).catch(1),
});
export type Filters = z.infer<typeof filterSchema>;
