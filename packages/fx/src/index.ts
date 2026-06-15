// packages/fx/src/index.ts
export type {
  CurrencyCode,
  RateTable,
  ConversionResult,
  Money,
} from "./types";
export type { SumResult } from "./aggregate";
export { DEFAULT_RATES } from "./data";
export { convert } from "./convert";
export { sumInCurrency } from "./aggregate";
