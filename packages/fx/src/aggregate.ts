// packages/fx/src/aggregate.ts
import { convert } from "./convert";
import type { CurrencyCode, Money, RateTable } from "./types";

export interface SumResult {
  /** Total of all convertible items, expressed in the target currency. */
  total: number;
  /** Distinct currencies that could not be converted (excluded from total). */
  missing: CurrencyCode[];
}

/**
 * Sum monetary amounts into a single target currency. Items whose currency
 * cannot be converted are excluded from the total and listed in `missing`
 * (deduplicated, in first-seen order), so the caller can surface them rather
 * than silently mis-totalling.
 */
export function sumInCurrency(
  items: Money[],
  to: CurrencyCode,
  table: RateTable,
): SumResult {
  let total = 0;
  const missing: CurrencyCode[] = [];

  for (const item of items) {
    const { amount, fallback } = convert(item.amount, item.currency, to, table);
    if (fallback) {
      if (!missing.includes(item.currency)) {
        missing.push(item.currency);
      }
      continue;
    }
    total += amount;
  }

  return { total, missing };
}
