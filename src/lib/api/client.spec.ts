import cases from "./http-cases.json";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { decode } from "./client";
const payload = z.object({
  id: z.string().min(1),
  version: z.number().int().positive(),
});
function response(status: number, data: unknown, code?: string, http = status) {
  return new Response(
    JSON.stringify({
      statusCode: status,
      success: !code,
      data,
      message: code ?? null,
      errors: code ? [{ code, message: code }] : null,
    }),
    { status: http, headers: { "X-Correlation-Id": "trace-test" } },
  );
}
describe("JSON envelope", () => {
  it("decodes an entity", async () => {
    const record = { id: "fixture", version: 2 };
    expect(await decode(response(200, record), payload)).toEqual(record);
  });
  it("rejects invalid data before replacing cached data", async () => {
    let cache = { id: "fixture", version: 1 };
    await expect(
      decode(response(200, { id: "fixture", version: "two" }), payload).then(
        (v) => (cache = v),
      ),
    ).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
    expect(cache.version).toBe(1);
  });
  it.each([
    [400, "INVALID_QUANTITY"],
    [409, "STALE_VERSION"],
    [404, "NOT_FOUND"],
  ] as const)("reports error %s", async (status, code) => {
    await expect(
      decode(response(status, null, code), payload),
    ).rejects.toMatchObject({ code, status, correlationId: "trace-test" });
  });
  it("rejects mismatched transport status", async () => {
    await expect(
      decode(response(200, { id: "x", version: 1 }, undefined, 503), payload),
    ).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
  });
});

describe("HTTP contract fixtures", () => {
  it.each(cases)("$case", async (item) => {
    const response = new Response(JSON.stringify(item.body), {
      status: item.http,
      headers: { "X-Correlation-Id": "trace-001" },
    });
    const result = decode(response, payload);
    if (item.expect === "cache")
      await expect(result).resolves.toEqual(item.body.data);
    else
      await expect(result).rejects.toMatchObject({
        correlationId: "trace-001",
        status: item.http,
        code:
          item.expect === "reject-before-cache"
            ? "INVALID_RESPONSE"
            : item.body.errors?.[0]?.code,
      });
  });
});
