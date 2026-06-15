import { DateTime } from "luxon";
import type { BillingCycle, IntervalUnit } from "./types";

const UNITS: readonly IntervalUnit[] = ["day", "week", "month", "year"];

/** Parse a `YYYY-MM-DD` calendar date in UTC. Throws on invalid input. */
export function parseAnchor(anchorDate: string): DateTime {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(anchorDate)) {
    throw new Error(`Invalid anchorDate: ${anchorDate}`);
  }
  const dt = DateTime.fromISO(anchorDate, { zone: "utc" });
  if (!dt.isValid) {
    throw new Error(`Invalid anchorDate: ${anchorDate}`);
  }
  return dt;
}

/** Throws if the cycle is structurally invalid. Returns void on success. */
export function validateCycle(cycle: BillingCycle): void {
  if (!UNITS.includes(cycle.intervalUnit)) {
    throw new Error(`Invalid intervalUnit: ${cycle.intervalUnit}`);
  }
  if (!Number.isInteger(cycle.intervalCount) || cycle.intervalCount < 1) {
    throw new Error(
      `intervalCount must be a positive integer, got ${cycle.intervalCount}`,
    );
  }
  parseAnchor(cycle.anchorDate);
}
