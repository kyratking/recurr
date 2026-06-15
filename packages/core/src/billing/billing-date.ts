import { DateTime } from "luxon";
import type { BillingCycle } from "./types";
import { parseAnchor, validateCycle } from "./validate";

/**
 * The n-th charge date counting from the anchor (n=0 is the anchor).
 * For month/year intervals the offset is always applied to the ORIGINAL
 * anchor, so Luxon's end-of-month clamping never accumulates into drift.
 */
export function nthOccurrence(cycle: BillingCycle, n: number): string {
  validateCycle(cycle);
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
  return result!.toISODate()!;
}
