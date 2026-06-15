// packages/fx/src/convert.ts
import type { ConversionResult, CurrencyCode, RateTable } from "./types";

/** A usable rate must be a positive, finite number (guards against 0 → Infinity). */
function isValidRate(rate: number | undefined): rate is number {
  return rate !== undefined && Number.isFinite(rate) && rate > 0;
}

/**
 * Convert `amount` from one currency to another using `table`.
 * Rates are "units of currency per 1 unit of base", so we route through the
 * base: amountInBase = amount / rate[from]; result = amountInBase * rate[to].
 * If either rate is missing or not a positive finite number, returns the
 * original amount with fallback=true — never a NaN/Infinity in the result.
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
  if (!isValidRate(fromRate) || !isValidRate(toRate)) {
    return { amount, fallback: true };
  }

  const amountInBase = amount / fromRate;
  return { amount: amountInBase * toRate, fallback: false };
}
