// packages/fx/src/data.ts
import type { RateTable } from "./types";

/**
 * Bundled offline rate snapshot (base USD). Used as the graceful-fallback
 * source; live fetching is a Stage-2 enhancement. Rates are approximate.
 */
export const DEFAULT_RATES: RateTable = {
  base: "USD",
  asOf: "2026-06-01",
  rates: {
    USD: 1,
    EUR: 0.92,
    GBP: 0.79,
    JPY: 155,
    INR: 83,
    CAD: 1.37,
    AUD: 1.5,
  },
};
