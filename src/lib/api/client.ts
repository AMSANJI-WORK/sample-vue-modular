import { z } from "zod";
import type { Role } from "../contracts";
const envelope = z.object({
  statusCode: z.number().int(),
  success: z.boolean(),
  data: z.unknown(),
  message: z.string().nullable(),
  errors: z
    .array(z.object({ code: z.string(), message: z.string() }))
    .nullable(),
});
export class ApiError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    readonly correlationId: string,
  ) {
    super(code);
  }
}
export async function decode<T>(
  response: Response,
  schema: z.ZodType<T>,
): Promise<T> {
  const error = (code: string) =>
    new ApiError(
      code,
      response.status,
      response.headers.get("x-correlation-id") ?? "",
    );
  const parsed = envelope.safeParse(await response.json().catch(() => null));
  if (
    !parsed.success ||
    response.status !== parsed.data.statusCode ||
    response.ok !== parsed.data.success
  )
    throw error("INVALID_RESPONSE");
  if (!response.ok)
    throw error(parsed.data.errors?.[0]?.code ?? "INVALID_RESPONSE");
  const payload = schema.safeParse(parsed.data.data);
  if (!payload.success || parsed.data.errors !== null)
    throw error("INVALID_RESPONSE");
  return payload.data;
}
export interface Context {
  role: Role;
  lag: boolean;
}
export async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  ctx: Context,
  options: { body?: unknown; signal?: AbortSignal; conflict?: boolean } = {},
) {
  const response = await fetch("/api" + path, {
    method: options.body ? "POST" : "GET",
    body: JSON.stringify(options.body),
    signal: options.signal,
    headers: {
      Authorization:
        ctx.role === "supervisor" ? "Bearer demo-review" : "Bearer demo-desk",
      "content-type": "application/json",
      "x-demo-lag": ctx.lag ? "1" : "0",
      "x-demo-conflict": options.conflict ? "1" : "0",
    },
  });
  return decode(response, schema);
}
