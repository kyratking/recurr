// packages/fx/src/types.ts

/** ISO 4217 currency code, e.g. "USD". */
export type CurrencyCode = string;

/** A snapshot of exchange rates relative to a single base currency. */
export interface RateTable {
  base: CurrencyCode;
  /** Calendar date `YYYY-MM-DD` the rates were captured ("rates as of"). */
  asOf: string;
  /** Units of each currency per 1 unit of `base`. Includes base itself = 1. */
  rates: Record<CurrencyCode, number>;
}

/** The outcome of a conversion. `fallback` is true when a rate was missing. */
export interface ConversionResult {
  /** Converted amount in the target currency, or the original amount on fallback. */
  amount: number;
  /** True when a needed rate was missing and no conversion was applied. */
  fallback: boolean;
}

/** A monetary amount in a specific currency. */
export interface Money {
  amount: number;
  currency: CurrencyCode;
}
