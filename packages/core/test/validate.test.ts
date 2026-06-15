import { describe, test, expect } from "bun:test";
import { validateCycle } from "../src/billing/validate";
import type { BillingCycle } from "../src/billing/types";

const valid: BillingCycle = {
  anchorDate: "2024-01-31",
  intervalUnit: "month",
  intervalCount: 1,
};

describe("validateCycle", () => {
  test("accepts a valid cycle", () => {
    expect(() => validateCycle(valid)).not.toThrow();
  });

  test("rejects an unknown interval unit", () => {
    expect(() =>
      validateCycle({ ...valid, intervalUnit: "fortnight" as never }),
    ).toThrow(/intervalUnit/);
  });

  test("rejects a non-positive interval count", () => {
    expect(() => validateCycle({ ...valid, intervalCount: 0 })).toThrow(
      /positive integer/,
    );
  });

  test("rejects a fractional interval count", () => {
    expect(() => validateCycle({ ...valid, intervalCount: 1.5 })).toThrow(
      /positive integer/,
    );
  });

  test("rejects a malformed anchor date", () => {
    expect(() => validateCycle({ ...valid, anchorDate: "2024-13-40" })).toThrow(
      /anchorDate/,
    );
  });

  test("rejects ISO week-date format", () => {
    expect(() => validateCycle({ ...valid, anchorDate: "2024-W05-1" })).toThrow(
      /anchorDate/,
    );
  });

  test("rejects a datetime string", () => {
    expect(() =>
      validateCycle({ ...valid, anchorDate: "2024-01-31T00:00:00" }),
    ).toThrow(/anchorDate/);
  });
});
