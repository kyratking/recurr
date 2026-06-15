import { describe, test, expect } from "bun:test";
import { formatMoney } from "../src/lib/format";

describe("formatMoney", () => {
  test("formats USD with the dollar symbol and two decimals", () => {
    expect(formatMoney(15.49, "USD")).toBe("$15.49");
  });
  test("formats EUR with the euro symbol", () => {
    expect(formatMoney(11.99, "EUR")).toBe("€11.99");
  });
  test("formats JPY with no decimal places", () => {
    expect(formatMoney(155, "JPY")).toBe("¥155");
  });
  test("falls back to the currency code for unknown currencies", () => {
    expect(formatMoney(10, "XTS")).toContain("XTS");
  });
  test("rounds to the currency's standard fraction digits", () => {
    expect(formatMoney(9.005, "USD")).toBe("$9.01");
  });
});
