// packages/store/src/index.ts
export type {
  Subscription,
  NewSubscription,
  SubscriptionPatch,
  SubscriptionStatus,
  ReminderConfig,
  CostHistoryEntry,
  RepoDeps,
} from "./types";
// Re-exported so consumers (e.g. UI forms) get the interval-unit type from
// @subtracker/store without reaching into @subtracker/core directly.
export type { IntervalUnit } from "@subtracker/core";
export { SubTrackerDB } from "./db";
export { SubscriptionRepository } from "./repository";
export { nextChargeFor, upcomingChargesFor } from "./projections";
