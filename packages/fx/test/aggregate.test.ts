import { describe, test, expect } from "bun:test";
import { sumInCurrency } from "../src/aggregate";
import { DEFAULT_RATES } from "../src/data";
import type { Money } from "../src/types";

const T = DEFAULT_RATES;

describe("sumInCurrency", () => {
  test("sums same-currency amounts", () => {
    const items: Money[] = [
      { amount: 10, currency: "USD" },
      { amount: 15, currency: "USD" },
    ];
    expect(sumInCurrency(items, "USD", T)).toEqual({ total: 25, missing: [] });
  });

  test("converts mixed currencies into the target", () => {
    const items: Money[] = [
      { amount: 100, currency: "USD" },
      { amount: 92, currency: "EUR" }, // -> 100 USD
    ];
    const r = sumInCurrency(items, "USD", T);
    expect(r.missing).toEqual([]);
    expect(r.total).toBeCloseTo(200, 6);
  });

  test("excludes amounts in unknown currencies and reports them", () => {
    const items: Money[] = [
      { amount: 100, currency: "USD" },
      { amount: 10, currency: "XYZ" },
    ];
    const r = sumInCurrency(items, "USD", T);
    expect(r.total).toBeCloseTo(100, 6);
    expect(r.missing).toEqual(["XYZ"]);
  });

  test("deduplicates repeated missing currencies", () => {
    const items: Money[] = [
      { amount: 1, currency: "XYZ" },
      { amount: 2, currency: "XYZ" },
    ];
    const r = sumInCurrency(items, "USD", T);
    expect(r.total).toBe(0);
    expect(r.missing).toEqual(["XYZ"]);
  });

  test("an unknown target currency reports every item as missing", () => {
    const items: Money[] = [{ amount: 100, currency: "USD" }];
    const r = sumInCurrency(items, "XYZ", T);
    expect(r.total).toBe(0);
    expect(r.missing).toEqual(["USD"]);
  });

  test("empty input yields a zero total and no missing", () => {
    expect(sumInCurrency([], "USD", T)).toEqual({ total: 0, missing: [] });
  });
});
