import "fake-indexeddb/auto";
import { describe, test, expect } from "bun:test";
import { SubTrackerDB } from "../src/db";
import type { Subscription } from "../src/types";

function record(over: Partial<Subscription>): Subscription {
  return {
    id: crypto.randomUUID(),
    name: "Test",
    cost: 1,
    currency: "USD",
    intervalUnit: "month",
    intervalCount: 1,
    anchorDate: "2024-01-01",
    status: "active",
    category: "Other",
    reminderConfig: { enabled: false, daysBefore: 3 },
    costHistory: [],
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
    ...over,
  };
}

describe("SubTrackerDB", () => {
  test("exposes a subscriptions table at version 1", () => {
    const db = new SubTrackerDB(`db-${crypto.randomUUID()}`);
    expect(db.verno).toBe(1);
    expect(db.subscriptions).toBeDefined();
    db.close();
  });

  test("the status index supports filtering by status", async () => {
    const db = new SubTrackerDB(`db-${crypto.randomUUID()}`);
    await db.subscriptions.bulkAdd([
      record({ status: "active" }),
      record({ status: "active" }),
      record({ status: "cancelled" }),
    ]);

    const active = await db.subscriptions.where("status").equals("active").toArray();
    expect(active).toHaveLength(2);
    db.close();
  });
});
