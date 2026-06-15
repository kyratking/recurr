import { DateTime } from "luxon";
import type { BillingCycle } from "./types";
import { parseAnchor, validateCycle } from "./validate";

/**
 * The n-th charge date counting from the anchor (n=0 is the anchor).
 * For month/year intervals the offset is always applied to the ORIGINAL
 * anchor, so Luxon's end-of-month clamping never accumulates into drift.
 * n must be a non-negative integer (n=0 is the anchor).
 */
export function nthOccurrence(cycle: BillingCycle, n: number): string {
  validateCycle(cycle);
  if (!Number.isInteger(n) || n < 0) {
    throw new Error(`n must be a non-negative integer, got ${n}`);
  }
  const anchor = parseAnchor(cycle.anchorDate);
  const step = n * cycle.intervalCount;

  let result: DateTime;
  switch (cycle.intervalUnit) {
    case "day":
      result = anchor.plus({ days: step });
      break;
    case "week":
      result = anchor.plus({ weeks: step });
      break;
    case "month":
      result = anchor.plus({ months: step });
      break;
    case "year":
      result = anchor.plus({ years: step });
      break;
  }
  // result is always assigned: intervalUnit is exhaustively handled above.
  const iso = result!.toISODate();
  if (iso === null) {
    throw new Error("nthOccurrence produced an invalid date");
  }
  return iso;
}

/** Rough days-per-occurrence, used only to seed the search. */
function approxUnitDays(cycle: BillingCycle): number {
  const base =
    cycle.intervalUnit === "day"
      ? 1
      : cycle.intervalUnit === "week"
        ? 7
        : cycle.intervalUnit === "month"
          ? 30.44
          : 365.25;
  return base * cycle.intervalCount;
}

/** Smallest n such that nthOccurrence(cycle, n) is on/after `from`. */
function firstNOnOrAfter(cycle: BillingCycle, from: DateTime): number {
  const anchor = parseAnchor(cycle.anchorDate);
  const fromMs = from.toMillis();

  let n = 0;
  const diffDays = from.diff(anchor, "days").days;
  if (diffDays > 0) {
    // Subtract 2 to bias toward the cheaper up-loop; the correction loops
    // below fix any remaining off-by-one in either direction.
    n = Math.max(0, Math.floor(diffDays / approxUnitDays(cycle)) - 2);
  }

  const occMs = (k: number) => parseAnchor(nthOccurrence(cycle, k)).toMillis();

  // Correct downward if the estimate overshot, then upward until on/after.
  while (n > 0 && occMs(n - 1) >= fromMs) n -= 1;
  while (occMs(n) < fromMs) n += 1;
  return n;
}

/** The earliest charge date on or after `from` (inclusive). */
export function nextChargeOnOrAfter(cycle: BillingCycle, from: string): string {
  validateCycle(cycle);
  const fromDT = parseAnchor(from);
  return nthOccurrence(cycle, firstNOnOrAfter(cycle, fromDT));
}

/** The next `count` charge dates starting on or after `from` (inclusive). */
export function upcomingCharges(
  cycle: BillingCycle,
  from: string,
  count: number,
): string[] {
  validateCycle(cycle);
  if (!Number.isInteger(count) || count < 1) {
    throw new Error(`count must be a positive integer, got ${count}`);
  }
  const fromDT = parseAnchor(from);
  const start = firstNOnOrAfter(cycle, fromDT);
  const out: string[] = [];
  for (let i = 0; i < count; i += 1) {
    out.push(nthOccurrence(cycle, start + i));
  }
  return out;
}
