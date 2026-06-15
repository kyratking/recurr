import "fake-indexeddb/auto";
import { describe, test, expect } from "bun:test";
import {
  SubTrackerDB,
  SubscriptionRepository,
  nextChargeFor,
  upcomingChargesFor,
} from "@subtracker/store";
import type {
  Subscription,
  NewSubscription,
  SubscriptionPatch,
  SubscriptionStatus,
  ReminderConfig,
  CostHistoryEntry,
  RepoDeps,
  IntervalUnit,
} from "@subtracker/store";

describe("public API surface", () => {
  test("create → next-charge flow works through the package entry point", async () => {
    const db = new SubTrackerDB(`api-${crypto.randomUUID()}`);
    const repo = new SubscriptionRepository(db);
    const created = await repo.create({
      name: "Netflix",
      cost: 15.49,
      currency: "USD",
      intervalUnit: "month",
      intervalCount: 1,
      anchorDate: "2024-01-31",
      category: "Streaming",
    } satisfies NewSubscription);

    expect(created.id).toBeString();
    expect(nextChargeFor(created, "2024-03-01")).toBe("2024-03-31");
    expect(upcomingChargesFor(created, "2024-02-01", 1)).toEqual(["2024-02-29"]);

    const _patch: SubscriptionPatch = { name: "x" };
    const _status: SubscriptionStatus = "active";
    const _reminder: ReminderConfig = { enabled: false, daysBefore: 3 };
    const _entry: CostHistoryEntry = { cost: 1, currency: "USD", effectiveFrom: "2024-01-01" };
    const _deps: Partial<RepoDeps> = {};
    const _sub: Subscription = created;
    const _unit: IntervalUnit = "month";
    expect([_patch, _status, _reminder, _entry, _deps, _sub, _unit]).toBeDefined();
    db.close();
  });
});
