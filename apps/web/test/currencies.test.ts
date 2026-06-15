import { describe, test, expect } from "bun:test";
import { CURRENCIES } from "../src/lib/currencies";

describe("CURRENCIES", () => {
  test("is non-empty and includes the fx-known currencies", () => {
    const codes = CURRENCIES.map((c) => c.code);
    for (const c of ["USD", "EUR", "GBP", "JPY", "INR", "CAD", "AUD"]) {
      expect(codes).toContain(c);
    }
  });
  test("every code is a 3-letter uppercase ISO code and unique", () => {
    const codes = CURRENCIES.map((c) => c.code);
    for (const c of codes) expect(c).toMatch(/^[A-Z]{3}$/);
    expect(new Set(codes).size).toBe(codes.length);
  });
  test("every entry has a non-empty name", () => {
    for (const c of CURRENCIES) expect(c.name.trim()).not.toBe("");
  });
});
