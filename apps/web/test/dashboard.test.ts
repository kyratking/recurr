import { describe, test, expect } from "bun:test";
import { computeDashboard } from "../src/lib/dashboard";
import { DEFAULT_RATES } from "@subtracker/fx";
import type { Subscription } from "@subtracker/store";

let id = 0;
function sub(over: Partial<Subscription>): Subscription {
  id += 1;
  return {
    id: `s${id}`,
    name: "X",
    cost: 10,
    currency: "USD",
    intervalUnit: "month",
    intervalCount: 1,
    anchorDate: "2024-01-15",
    status: "active",
    category: "Other",
    reminderConfig: { enabled: false, daysBefore: 3 },
    costHistory: [],
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
    ...over,
  };
}

const T = DEFAULT_RATES;

describe("computeDashboard", () => {
  test("sums annualized cost of active subs in the base currency", () => {
    const d = computeDashboard(
      [sub({ cost: 10, intervalUnit: "month" }), sub({ cost: 120, intervalUnit: "year" })],
      "USD",
      T,
    );
    expect(d.annual).toBeCloseTo(240, 6);
    expect(d.monthly).toBeCloseTo(20, 6);
    expect(d.activeCount).toBe(2);
    expect(d.missing).toEqual([]);
    expect(d.base).toBe("USD");
  });

  test("excludes non-active subscriptions", () => {
    const d = computeDashboard(
      [
        sub({ cost: 10, status: "active" }),
        sub({ cost: 999, status: "paused" }),
        sub({ cost: 999, status: "cancelled" }),
        sub({ cost: 999, status: "trial" }),
      ],
      "USD",
      T,
    );
    expect(d.activeCount).toBe(1);
    expect(d.annual).toBeCloseTo(120, 6);
  });

  test("converts foreign currencies into the base", () => {
    const d = computeDashboard(
      [sub({ cost: 92, currency: "EUR", intervalUnit: "year" })],
      "USD",
      T,
    );
    expect(d.annual).toBeCloseTo(100, 6);
    expect(d.missing).toEqual([]);
  });

  test("reports currencies it cannot convert and excludes them", () => {
    const d = computeDashboard(
      [
        sub({ cost: 10, currency: "USD", intervalUnit: "year" }),
        sub({ cost: 10, currency: "XYZ", intervalUnit: "year" }),
      ],
      "USD",
      T,
    );
    expect(d.annual).toBeCloseTo(10, 6);
    expect(d.missing).toEqual(["XYZ"]);
  });

  test("breaks spend down by category, sorted descending", () => {
    const d = computeDashboard(
      [
        sub({ cost: 10, intervalUnit: "year", category: "Music" }),
        sub({ cost: 50, intervalUnit: "year", category: "Software" }),
        sub({ cost: 5, intervalUnit: "year", category: "Software" }),
      ],
      "USD",
      T,
    );
    expect(d.byCategory).toEqual([
      { category: "Software", annual: 55 },
      { category: "Music", annual: 10 },
    ]);
  });

  test("empty input yields zeros", () => {
    const d = computeDashboard([], "USD", T);
    expect(d).toEqual({
      base: "USD",
      monthly: 0,
      annual: 0,
      missing: [],
      byCategory: [],
      activeCount: 0,
    });
  });
});
