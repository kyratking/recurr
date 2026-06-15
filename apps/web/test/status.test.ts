import { describe, test, expect } from "bun:test";
import { STATUSES, statusLabel } from "../src/lib/status";
import type { SubscriptionStatus } from "@subtracker/store";

describe("status", () => {
  test("lists the four statuses", () => {
    expect(STATUSES).toEqual(["active", "trial", "paused", "cancelled"]);
  });
  test("returns a human label for each", () => {
    const labels = STATUSES.map((s: SubscriptionStatus) => statusLabel(s));
    expect(labels).toEqual(["Active", "Trial", "Paused", "Cancelled"]);
  });
});
