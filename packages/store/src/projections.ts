// packages/store/src/projections.ts
import { nextChargeOnOrAfter, upcomingCharges } from "@subtracker/core";
import type { Subscription } from "./types";

function cycleOf(sub: Subscription) {
  return {
    anchorDate: sub.anchorDate,
    intervalUnit: sub.intervalUnit,
    intervalCount: sub.intervalCount,
  };
}

/** The next charge date (`YYYY-MM-DD`) on or after `from` for this subscription. */
export function nextChargeFor(sub: Subscription, from: string): string {
  return nextChargeOnOrAfter(cycleOf(sub), from);
}

/** The next `count` charge dates on or after `from` for this subscription. */
export function upcomingChargesFor(
  sub: Subscription,
  from: string,
  count: number,
): string[] {
  return upcomingCharges(cycleOf(sub), from, count);
}
