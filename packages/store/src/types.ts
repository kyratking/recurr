// packages/store/src/types.ts
import type { IntervalUnit } from "@subtracker/core";

export type SubscriptionStatus = "active" | "trial" | "paused" | "cancelled";

/** A recorded price for a subscription. The history powers price-hike detection later. */
export interface CostHistoryEntry {
  cost: number;
  /** ISO 4217 currency code, e.g. "USD". */
  currency: string;
  /** Calendar date `YYYY-MM-DD` this price took effect. */
  effectiveFrom: string;
}

export interface ReminderConfig {
  enabled: boolean;
  /** Remind this many days before a charge. */
  daysBefore: number;
}

/**
 * A tracked subscription. The billing-cycle fields (`anchorDate`,
 * `intervalUnit`, `intervalCount`) feed `@subtracker/core`; the next charge
 * date is always COMPUTED from them, never stored.
 */
export interface Subscription {
  id: string;
  /** Optional reference into the service catalog (added in a later plan). */
  serviceId?: string;
  name: string;
  cost: number;
  /** ISO 4217 currency code, e.g. "USD". */
  currency: string;
  intervalUnit: IntervalUnit;
  intervalCount: number;
  /** Calendar date `YYYY-MM-DD`; the non-drifting billing anchor. */
  anchorDate: string;
  status: SubscriptionStatus;
  /** Calendar date `YYYY-MM-DD`. */
  trialEndDate?: string;
  category: string;
  /** Display label only, e.g. "Visa ••1234" — never real card data. */
  paymentLabel?: string;
  notes?: string;
  reminderConfig: ReminderConfig;
  costHistory: CostHistoryEntry[];
  /** ISO 8601 timestamp. */
  createdAt: string;
  /** ISO 8601 timestamp; drives sync (last-write-wins). */
  updatedAt: string;
}

/** Fields a caller supplies to create a subscription. */
export interface NewSubscription {
  serviceId?: string;
  name: string;
  cost: number;
  currency: string;
  intervalUnit: IntervalUnit;
  intervalCount: number;
  anchorDate: string;
  /** Defaults to "active". */
  status?: SubscriptionStatus;
  trialEndDate?: string;
  category: string;
  paymentLabel?: string;
  notes?: string;
  /** Defaults to { enabled: false, daysBefore: 3 }. */
  reminderConfig?: ReminderConfig;
}

/** Mutable fields for an update. `costHistory` is managed by the repository, not patched directly. */
export type SubscriptionPatch = Partial<
  Omit<Subscription, "id" | "createdAt" | "updatedAt" | "costHistory">
>;

/** Injectable clock and id generator, so timestamps/ids are deterministic in tests. */
export interface RepoDeps {
  /** Returns an ISO 8601 timestamp. */
  now: () => string;
  genId: () => string;
}
