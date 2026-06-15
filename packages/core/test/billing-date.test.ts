import { describe, test, expect } from "bun:test";
import { nthOccurrence } from "../src/billing/billing-date";
import type { BillingCycle } from "../src/billing/types";

function occ(cycle: BillingCycle, n: number): string {
  return nthOccurrence(cycle, n);
}

describe("nthOccurrence — clamp rule", () => {
  const jan31Monthly: BillingCycle = {
    anchorDate: "2024-01-31",
    intervalUnit: "month",
    intervalCount: 1,
  };

  test("n=0 is the anchor itself", () => {
    expect(occ(jan31Monthly, 0)).toBe("2024-01-31");
  });

  test("clamps to Feb 29 in a leap year then snaps back to 31", () => {
    expect(occ(jan31Monthly, 1)).toBe("2024-02-29"); // 2024 is a leap year
    expect(occ(jan31Monthly, 2)).toBe("2024-03-31");
    expect(occ(jan31Monthly, 3)).toBe("2024-04-30");
    expect(occ(jan31Monthly, 4)).toBe("2024-05-31");
  });

  test("does not drift — never permanently stuck on the 28th/30th", () => {
    expect(occ(jan31Monthly, 13)).toBe("2025-02-28");
    expect(occ(jan31Monthly, 14)).toBe("2025-03-31");
  });

  test("quarterly (every 3 months) from the 31st", () => {
    const quarterly: BillingCycle = {
      anchorDate: "2024-01-31",
      intervalUnit: "month",
      intervalCount: 3,
    };
    expect(occ(quarterly, 1)).toBe("2024-04-30");
    expect(occ(quarterly, 2)).toBe("2024-07-31");
  });

  test("yearly on Feb 29 clamps to Feb 28 in non-leap years", () => {
    const leapYearly: BillingCycle = {
      anchorDate: "2024-02-29",
      intervalUnit: "year",
      intervalCount: 1,
    };
    expect(occ(leapYearly, 1)).toBe("2025-02-28");
    expect(occ(leapYearly, 2)).toBe("2026-02-28");
    expect(occ(leapYearly, 4)).toBe("2028-02-29"); // next leap year
  });

  test("weekly and biweekly add fixed days (no clamping)", () => {
    const weekly: BillingCycle = {
      anchorDate: "2024-01-31",
      intervalUnit: "week",
      intervalCount: 1,
    };
    expect(occ(weekly, 1)).toBe("2024-02-07");
    const biweekly: BillingCycle = { ...weekly, intervalCount: 2 };
    expect(occ(biweekly, 1)).toBe("2024-02-14");
  });

  test("daily adds fixed days", () => {
    const daily: BillingCycle = {
      anchorDate: "2024-02-28",
      intervalUnit: "day",
      intervalCount: 1,
    };
    expect(occ(daily, 1)).toBe("2024-02-29");
    expect(occ(daily, 2)).toBe("2024-03-01");
  });
});

describe("nthOccurrence — n validation", () => {
  const jan31Monthly: BillingCycle = {
    anchorDate: "2024-01-31",
    intervalUnit: "month",
    intervalCount: 1,
  };

  test("throws on a fractional n", () => {
    expect(() => nthOccurrence(jan31Monthly, 1.5)).toThrow(
      /non-negative integer/,
    );
  });

  test("throws on NaN n", () => {
    expect(() => nthOccurrence(jan31Monthly, NaN)).toThrow(
      /non-negative integer/,
    );
  });

  test("throws on Infinity n", () => {
    expect(() => nthOccurrence(jan31Monthly, Infinity)).toThrow(
      /non-negative integer/,
    );
  });

  test("throws on a negative n", () => {
    expect(() => nthOccurrence(jan31Monthly, -1)).toThrow(
      /non-negative integer/,
    );
  });
});
