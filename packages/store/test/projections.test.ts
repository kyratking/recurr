import { describe, test, expect } from "bun:test";
import { nextChargeFor, upcomingChargesFor } from "../src/projections";
import type { Subscription } from "../src/types";

const sub: Subscription = {
  id: "id-1",
  name: "Netflix",
  cost: 15.49,
  currency: "USD",
  intervalUnit: "month",
  intervalCount: 1,
  anchorDate: "2024-01-31",
  status: "active",
  category: "Streaming",
  reminderConfig: { enabled: false, daysBefore: 3 },
  costHistory: [],
  createdAt: "2024-01-01T00:00:00.000Z",
  updatedAt: "2024-01-01T00:00:00.000Z",
};

describe("projections", () => {
  test("nextChargeFor computes the next charge on/after a date (clamp rule)", () => {
    expect(nextChargeFor(sub, "2024-03-01")).toBe("2024-03-31");
  });

  test("nextChargeFor is inclusive of a charge date", () => {
    expect(nextChargeFor(sub, "2024-02-29")).toBe("2024-02-29");
  });

  test("upcomingChargesFor lists the next N charges", () => {
    expect(upcomingChargesFor(sub, "2024-02-01", 3)).toEqual([
      "2024-02-29",
      "2024-03-31",
      "2024-04-30",
    ]);
  });
});
