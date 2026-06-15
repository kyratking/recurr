import { describe, test, expect } from "bun:test";
import { periodsPerYear, annualMultiplier } from "../src/billing/annual";
import type { BillingCycle } from "../src/billing/types";

const cycle = (
  unit: BillingCycle["intervalUnit"],
  count: number,
): BillingCycle => ({ anchorDate: "2024-01-01", intervalUnit: unit, intervalCount: count });

describe("periodsPerYear", () => {
  test("monthly", () => {
    expect(periodsPerYear(cycle("month", 1))).toBeCloseTo(12, 10);
  });
  test("yearly", () => {
    expect(periodsPerYear(cycle("year", 1))).toBeCloseTo(1, 10);
  });
  test("quarterly (every 3 months)", () => {
    expect(periodsPerYear(cycle("month", 3))).toBeCloseTo(4, 10);
  });
  test("weekly", () => {
    expect(periodsPerYear(cycle("week", 1))).toBeCloseTo(365.2425 / 7, 10);
  });
  test("biweekly", () => {
    expect(periodsPerYear(cycle("week", 2))).toBeCloseTo(365.2425 / 14, 10);
  });
  test("daily", () => {
    expect(periodsPerYear(cycle("day", 1))).toBeCloseTo(365.2425, 10);
  });
  test("validates the cycle (rejects intervalCount 0)", () => {
    expect(() => periodsPerYear(cycle("month", 0))).toThrow(/positive integer/);
  });
});

describe("annualMultiplier", () => {
  test("equals periodsPerYear (annual cost = cost * multiplier)", () => {
    const c = cycle("month", 1);
    expect(annualMultiplier(c)).toBe(periodsPerYear(c));
  });
});
