// packages/fx/src/convert.ts
import type { ConversionResult, CurrencyCode, RateTable } from "./types";

/**
 * Convert `amount` from one currency to another using `table`.
 * Rates are "units of currency per 1 unit of base", so we route through the
 * base: amountInBase = amount / rate[from]; result = amountInBase * rate[to].
 * If either rate is missing, returns the original amount with fallback=true.
 */
export function convert(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  table: RateTable,
): ConversionResult {
  if (from === to) {
    return { amount, fallback: false };
  }

  const fromRate = table.rates[from];
  const toRate = table.rates[to];
  if (fromRate === undefined || toRate === undefined) {
    return { amount, fallback: true };
  }

  const amountInBase = amount / fromRate;
  return { amount: amountInBase * toRate, fallback: false };
}
