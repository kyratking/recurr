import { describe, test, expect } from "bun:test";
import { convert, sumInCurrency, DEFAULT_RATES } from "@subtracker/fx";
import type {
  CurrencyCode,
  RateTable,
  ConversionResult,
  Money,
  SumResult,
} from "@subtracker/fx";

describe("public API surface", () => {
  test("conversion and aggregation work through the package entry point", () => {
    const table: RateTable = DEFAULT_RATES;
    const r: ConversionResult = convert(100, "USD", "EUR", table);
    expect(r.amount).toBeCloseTo(92, 6);

    const items: Money[] = [
      { amount: 10, currency: "USD" },
      { amount: 92, currency: "EUR" },
    ];
    const sum: SumResult = sumInCurrency(items, "USD", table);
    expect(sum.total).toBeCloseTo(110, 6);

    const _code: CurrencyCode = "USD";
    expect(_code).toBe("USD");
  });
});
