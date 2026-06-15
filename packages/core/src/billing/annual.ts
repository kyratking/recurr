// packages/core/src/billing/annual.ts
import type { BillingCycle } from "./types";
import { validateCycle } from "./validate";

/** Average days per year (Gregorian), matching the day/week period math. */
const DAYS_PER_YEAR = 365.2425;

/**
 * How many charges occur per year for a cycle. Pure frequency math derived
 * from {intervalUnit, intervalCount}; no money, no dates beyond validation.
 * day/week use the average-Gregorian-year constant; month/year are exact.
 */
export function periodsPerYear(cycle: BillingCycle): number {
  validateCycle(cycle);
  switch (cycle.intervalUnit) {
    case "day":
      return DAYS_PER_YEAR / cycle.intervalCount;
    case "week":
      return DAYS_PER_YEAR / (7 * cycle.intervalCount);
    case "month":
      return 12 / cycle.intervalCount;
    case "year":
      return 1 / cycle.intervalCount;
  }
}

/** Multiply a per-charge cost by this to get the annualized cost. */
export function annualMultiplier(cycle: BillingCycle): number {
  return periodsPerYear(cycle);
}
