import { describe, test, expect } from "bun:test";
import { toCsv } from "../src/lib/csv";
import type { Subscription } from "@subtracker/store";

function sub(over: Partial<Subscription>): Subscription {
  return {
    id: "s1",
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
    ...over,
  };
}

describe("toCsv", () => {
  test("emits a header row even with no subscriptions", () => {
    const csv = toCsv([]);
    expect(csv.split("\n")[0]).toContain("name");
    expect(csv.split("\n")).toHaveLength(1);
  });

  test("emits one row per subscription with key fields", () => {
    const csv = toCsv([sub({})]);
    const lines = csv.split("\n");
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain("Netflix");
    expect(lines[1]).toContain("15.49");
    expect(lines[1]).toContain("USD");
  });

  test("escapes values containing commas, quotes, or newlines", () => {
    const csv = toCsv([sub({ notes: 'has, comma and "quote"' })]);
    const row = csv.split("\n")[1]!;
    expect(row).toContain('"has, comma and ""quote"""');
  });
});
