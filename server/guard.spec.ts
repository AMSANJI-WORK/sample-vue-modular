import { describe, it, expect } from "vitest";
import { createDesk } from "./desk";
describe("role enforcement", () => {
  it("forbids an operator from approving a pending request directly", () => {
    const desk = createDesk();
    expect(
      desk.decide("operator", "EX-1041", {
        action: "approve",
        version: 2,
        reason: "Reviewed",
      }),
    ).toMatchObject({ status: 403 });
    expect(desk.find("EX-1041")?.status).toBe("pending");
  });
});
it("makes a replay harmless and records a single approval", () => {
  const d = createDesk();
  const cmd = { action: "request", reason: "duplicate", version: 1 } as const;
  expect(d.decide("operator", "EX-1042", cmd).status).toBe(200);
  expect(d.decide("operator", "EX-1042", cmd).status).toBe(409);
  expect(d.find("EX-1042")?.history).toHaveLength(1);
  expect(
    d.decide("supervisor", "EX-1042", {
      action: "approve",
      version: 2,
      reason: "checked",
    }).status,
  ).toBe(200);
  expect(d.find("EX-1042")?.history).toHaveLength(2);
});
