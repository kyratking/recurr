import { describe, test, expect } from "bun:test";
import { chargesForMonth, upcomingList } from "../src/lib/calendar";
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
    anchorDate: "2024-01-31",
    status: "active",
    category: "Other",
    reminderConfig: { enabled: false, daysBefore: 3 },
    costHistory: [],
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
    ...over,
  };
}

describe("chargesForMonth", () => {
  test("places a monthly charge on its clamped day (Feb)", () => {
    const charges = chargesForMonth([sub({ anchorDate: "2024-01-31" })], 2024, 1);
    expect(charges.map((c) => c.day)).toContain(29);
  });

  test("ignores non-active subs", () => {
    const charges = chargesForMonth(
      [sub({ status: "cancelled", anchorDate: "2024-02-10" })],
      2024,
      1,
    );
    expect(charges).toHaveLength(0);
  });

  test("includes multiple weekly charges within the month", () => {
    const charges = chargesForMonth(
      [sub({ intervalUnit: "week", intervalCount: 1, anchorDate: "2024-02-01" })],
      2024,
      1,
    );
    expect(charges.length).toBe(5);
  });
});

describe("upcomingList", () => {
  test("returns each active sub's next charge, soonest first", () => {
    const list = upcomingList(
      [
        sub({ name: "A", anchorDate: "2024-01-10", intervalUnit: "month" }),
        sub({ name: "B", anchorDate: "2024-01-20", intervalUnit: "month" }),
      ],
      "2024-01-15",
      10,
    );
    expect(list.map((i) => i.name)).toEqual(["B", "A"]);
  });

  test("respects the count limit and excludes inactive", () => {
    const list = upcomingList(
      [sub({ name: "A" }), sub({ name: "B", status: "paused" })],
      "2024-01-01",
      5,
    );
    expect(list.map((i) => i.name)).toEqual(["A"]);
  });
});
