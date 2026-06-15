// apps/web/src/lib/format.ts

/**
 * Format a monetary amount using the currency's locale conventions.
 * Locale defaults to en-US for deterministic, stable output; unknown/non-ISO
 * currency codes render with the code itself (Intl fallback).
 */
export function formatMoney(
  amount: number,
  currency: string,
  locale = "en-US",
): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}
