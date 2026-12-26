import { z } from "zod";
export const roleSchema = z.enum(["operator", "supervisor"]);
export type Role = z.infer<typeof roleSchema>;
export const statusSchema = z.enum([
  "open",
  "pending",
  "cancelled",
  "rejected",
]);
export type Status = z.infer<typeof statusSchema>;
export const actionSchema = z.enum(["request", "approve", "reject"]);
export type Action = z.infer<typeof actionSchema>;
export const commandSchema = z
  .object({
    action: actionSchema,
    version: z.number().int().positive(),
    reason: z.string().trim().min(1).max(240),
  })
  .strict();
export type Command = z.infer<typeof commandSchema>;
