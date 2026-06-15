// packages/store/src/repository.ts
import { validateCycle } from "@subtracker/core";
import type { SubTrackerDB } from "./db";
import type {
  NewSubscription,
  RepoDeps,
  Subscription,
  SubscriptionPatch,
  SubscriptionStatus,
} from "./types";

const defaultDeps: RepoDeps = {
  now: () => new Date().toISOString(),
  genId: () => crypto.randomUUID(),
};

const defaultReminder = { enabled: false, daysBefore: 3 } as const;

const VALID_STATUSES: readonly SubscriptionStatus[] = [
  "active",
  "trial",
  "paused",
  "cancelled",
];

/** Guards a status value that may have arrived untyped (cast / deserialized JSON). */
function assertValidStatus(status: string | undefined): void {
  if (status !== undefined && !VALID_STATUSES.includes(status as SubscriptionStatus)) {
    throw new Error(`invalid status: ${status}`);
  }
}

/** Validate the fields that make up a billing cycle, plus money/name fields. */
function assertValidFields(s: {
  name: string;
  cost: number;
  currency: string;
  anchorDate: string;
  intervalUnit: Subscription["intervalUnit"];
  intervalCount: number;
}): void {
  if (s.name.trim() === "") {
    throw new Error("name is required");
  }
  if (!Number.isFinite(s.cost) || s.cost < 0) {
    throw new Error(`cost must be a non-negative number, got ${s.cost}`);
  }
  if (s.currency.trim() === "") {
    throw new Error("currency is required");
  }
  validateCycle({
    anchorDate: s.anchorDate,
    intervalUnit: s.intervalUnit,
    intervalCount: s.intervalCount,
  });
}

/** CRUD over the local IndexedDB store; the offline source of truth. */
export class SubscriptionRepository {
  private readonly deps: RepoDeps;

  constructor(
    private readonly db: SubTrackerDB,
    deps: Partial<RepoDeps> = {},
  ) {
    this.deps = { ...defaultDeps, ...deps };
  }

  async create(input: NewSubscription): Promise<Subscription> {
    assertValidFields(input);
    assertValidStatus(input.status);

    const ts = this.deps.now();
    const record: Subscription = {
      id: this.deps.genId(),
      serviceId: input.serviceId,
      name: input.name,
      cost: input.cost,
      currency: input.currency,
      intervalUnit: input.intervalUnit,
      intervalCount: input.intervalCount,
      anchorDate: input.anchorDate,
      status: input.status ?? "active",
      trialEndDate: input.trialEndDate,
      category: input.category,
      paymentLabel: input.paymentLabel,
      notes: input.notes,
      reminderConfig: input.reminderConfig ?? { ...defaultReminder },
      costHistory: [
        {
          cost: input.cost,
          currency: input.currency,
          effectiveFrom: input.anchorDate,
        },
      ],
      createdAt: ts,
      updatedAt: ts,
    };

    await this.db.subscriptions.add(record);
    return record;
  }

  async get(id: string): Promise<Subscription | undefined> {
    return this.db.subscriptions.get(id);
  }

  async list(): Promise<Subscription[]> {
    return this.db.subscriptions.toArray();
  }

  async update(id: string, patch: SubscriptionPatch): Promise<Subscription> {
    const existing = await this.db.subscriptions.get(id);
    if (!existing) {
      throw new Error(`subscription not found: ${id}`);
    }

    const merged: Subscription = { ...existing, ...patch };
    assertValidFields(merged);
    assertValidStatus(patch.status);

    const ts = this.deps.now();
    const costChanged = patch.cost !== undefined && patch.cost !== existing.cost;
    const currencyChanged =
      patch.currency !== undefined && patch.currency !== existing.currency;

    // Append-only history. Multiple changes on the same calendar day produce
    // multiple entries sharing one effectiveFrom; the last entry is the
    // effective price. A future price-hike feature should treat it that way.
    if (costChanged || currencyChanged) {
      merged.costHistory = [
        ...existing.costHistory,
        {
          cost: merged.cost,
          currency: merged.currency,
          effectiveFrom: ts.slice(0, 10),
        },
      ];
    } else {
      merged.costHistory = existing.costHistory;
    }

    merged.updatedAt = ts;
    await this.db.subscriptions.put(merged);
    return merged;
  }

  async setStatus(
    id: string,
    status: SubscriptionStatus,
  ): Promise<Subscription> {
    return this.update(id, { status });
  }

  async remove(id: string): Promise<void> {
    await this.db.subscriptions.delete(id);
  }
}
