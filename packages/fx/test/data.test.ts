import { describe, test, expect } from "bun:test";
import { DEFAULT_RATES } from "../src/data";

describe("DEFAULT_RATES integrity", () => {
  test("includes the base currency at rate 1", () => {
    expect(DEFAULT_RATES.rates[DEFAULT_RATES.base]).toBe(1);
  });

  test("asOf is a YYYY-MM-DD calendar date", () => {
    expect(DEFAULT_RATES.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test("every rate is a positive finite number", () => {
    for (const rate of Object.values(DEFAULT_RATES.rates)) {
      expect(Number.isFinite(rate)).toBe(true);
      expect(rate).toBeGreaterThan(0);
    }
  });
});
