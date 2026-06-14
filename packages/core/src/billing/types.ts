// packages/core/src/billing/types.ts

/** The unit of a recurring billing interval. */
export type IntervalUnit = "day" | "week" | "month" | "year";

/**
 * A recurring billing cycle.
 *
 * `anchorDate` is the "ideal" billing day and is the single source of truth.
 * Concrete charge dates are always COMPUTED from it (never stored or
 * incremented) so the schedule can never drift. For an anchor on the 31st,
 * months without a 31st clamp to their last day, then snap back to 31.
 */
export interface BillingCycle {
  /** Calendar date `YYYY-MM-DD` of the first/anchor charge. No time, no timezone. */
  anchorDate: string;
  intervalUnit: IntervalUnit;
  /** How many units between charges. Positive integer (1 = every unit). */
  intervalCount: number;
}
