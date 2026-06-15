import { describe, test, expect } from "bun:test";
import {
  validateCycle,
  nthOccurrence,
  nextChargeOnOrAfter,
  upcomingCharges,
} from "@subtracker/core";
import type { BillingCycle, IntervalUnit } from "@subtracker/core";

describe("public API surface", () => {
  test("exports are wired through the package entry point", () => {
    const unit: IntervalUnit = "month";
    const cycle: BillingCycle = {
      anchorDate: "2024-01-31",
      intervalUnit: unit,
      intervalCount: 1,
    };
    expect(() => validateCycle(cycle)).not.toThrow();
    expect(nthOccurrence(cycle, 1)).toBe("2024-02-29");
    expect(nextChargeOnOrAfter(cycle, "2024-03-01")).toBe("2024-03-31");
    expect(upcomingCharges(cycle, "2024-02-01", 1)).toEqual(["2024-02-29"]);
  });
});
