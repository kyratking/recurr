import { describe, test, expect } from "bun:test";
import { convert } from "../src/convert";
import { DEFAULT_RATES } from "../src/data";

const T = DEFAULT_RATES; // base USD; EUR 0.92, GBP 0.79

describe("convert", () => {
  test("same currency is a no-op", () => {
    expect(convert(100, "USD", "USD", T)).toEqual({ amount: 100, fallback: false });
  });

  test("same non-base currency is a no-op", () => {
    expect(convert(50, "EUR", "EUR", T)).toEqual({ amount: 50, fallback: false });
  });

  test("base to a quote currency", () => {
    const r = convert(100, "USD", "EUR", T);
    expect(r.fallback).toBe(false);
    expect(r.amount).toBeCloseTo(92, 6);
  });

  test("quote currency back to base", () => {
    const r = convert(92, "EUR", "USD", T);
    expect(r.fallback).toBe(false);
    expect(r.amount).toBeCloseTo(100, 6);
  });

  test("cross-currency via the base", () => {
    const r = convert(100, "EUR", "GBP", T);
    expect(r.fallback).toBe(false);
    expect(r.amount).toBeCloseTo((100 / 0.92) * 0.79, 6);
  });

  test("unknown target currency falls back to the original amount", () => {
    expect(convert(100, "USD", "XYZ", T)).toEqual({ amount: 100, fallback: true });
  });

  test("unknown source currency falls back to the original amount", () => {
    expect(convert(100, "XYZ", "USD", T)).toEqual({ amount: 100, fallback: true });
  });

  test("zero amount converts to zero", () => {
    expect(convert(0, "USD", "EUR", T)).toEqual({ amount: 0, fallback: false });
  });

  test("a non-positive rate in a custom table falls back instead of producing Infinity", () => {
    const broken = { base: "USD", asOf: "2026-06-01", rates: { USD: 1, ZZZ: 0 } };
    expect(convert(10, "ZZZ", "USD", broken)).toEqual({ amount: 10, fallback: true });
  });
});
