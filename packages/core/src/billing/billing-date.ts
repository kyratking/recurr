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
