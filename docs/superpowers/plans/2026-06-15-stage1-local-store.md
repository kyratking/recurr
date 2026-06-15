# Stage 1 — Local Store (Dexie) & Subscription CRUD Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build `@subtracker/store` — the offline, local-first source of truth: a Dexie/IndexedDB database, the full `Subscription` data model, a CRUD repository (with cost-history tracking on price changes), and projection helpers that bridge stored subscriptions to the `@subtracker/core` billing engine.

**Architecture:** A new Bun workspace package `packages/store` depending on `@subtracker/core` and `dexie`. IndexedDB is the on-device source of truth. The `SubscriptionRepository` wraps a `Dexie` table and is constructed with an injectable clock + id-generator (`RepoDeps`) so timestamps/ids are deterministic in tests. `nextChargeDate` is **never stored** — it is computed on demand from the stored billing-cycle fields via `@subtracker/core`. Tests run under Bun using `fake-indexeddb` to polyfill IndexedDB.

**Tech Stack:** Bun (runtime + `bun:test`), TypeScript, Dexie 4, fake-indexeddb (test only), `@subtracker/core` (workspace).

---

## Why this decomposition

This is Plan 2 of four Stage-1 sub-plans: (1) foundation + billing engine ✅ done, **(2) Dexie local store + CRUD ← this**, (3) service catalog + FX module, (4) UI. The UI plan (4) and the Stage-2 sync engine both consume this package, so the store lives in its own package rather than inside `apps/web`.

## File Structure

```
packages/store/
  package.json          # @subtracker/store — deps: @subtracker/core (workspace), dexie; dev: fake-indexeddb
  tsconfig.json         # extends ../../tsconfig.base.json, noEmit
  src/
    types.ts            # Subscription, NewSubscription, SubscriptionPatch, SubscriptionStatus, ReminderConfig, CostHistoryEntry, RepoDeps
    db.ts               # SubTrackerDB (Dexie subclass) — schema + indexes
    repository.ts       # SubscriptionRepository — create/get/list/update/setStatus/remove
    projections.ts      # nextChargeFor / upcomingChargesFor — bridge to @subtracker/core
    index.ts            # public barrel
  test/
    smoke.test.ts       # proves Dexie + fake-indexeddb work under Bun
    db.test.ts          # schema/index sanity
    repository.test.ts  # CRUD + validation + cost-history behaviour
    projections.test.ts # bridge to core
```

Responsibilities are split by concern: `db.ts` owns persistence/schema, `repository.ts` owns business rules (validation, defaults, timestamps, cost history), `projections.ts` owns the read-only bridge to the date engine. `types.ts` is the shared shape; `index.ts` is the only public surface.

---

### Task 1: Scaffold the store package + de-risk Dexie-under-Bun

The riskiest assumption in this plan is that Dexie + `fake-indexeddb` run cleanly under the Bun test runtime. This task proves it with a smoke test before any real code is written.

**Files:**
- Create: `packages/store/package.json`
- Create: `packages/store/tsconfig.json`
- Create: `packages/store/test/smoke.test.ts`

- [ ] **Step 1: Create `packages/store/package.json`**

```json
{
  "name": "@subtracker/store",
  "version": "0.0.0",
  "type": "module",
  "main": "./src/index.ts",
  "module": "./src/index.ts",
  "types": "./src/index.ts",
  "exports": {
    ".": "./src/index.ts"
  },
  "dependencies": {
    "@subtracker/core": "workspace:*",
    "dexie": "^4.0.8"
  },
  "devDependencies": {
    "fake-indexeddb": "^6.0.0"
  }
}
```

- [ ] **Step 2: Create `packages/store/tsconfig.json`**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "noEmit": true
  },
  "include": ["src", "test"]
}
```

- [ ] **Step 3: Install workspace dependencies**

Run (from repo root): `bun install`
Expected: `dexie` and `fake-indexeddb` resolve under the `store` workspace; `@subtracker/core` links via the `workspace:*` protocol; lockfile updates; exit 0.

- [ ] **Step 4: Write the smoke test** `packages/store/test/smoke.test.ts`

```ts
import "fake-indexeddb/auto";
import { describe, test, expect } from "bun:test";
import Dexie from "dexie";

describe("dexie + fake-indexeddb smoke test", () => {
  test("opens a db, writes and reads a record under Bun", async () => {
    const db = new Dexie(`smoke-${crypto.randomUUID()}`);
    db.version(1).stores({ items: "id" });
    const items = db.table<{ id: string; value: number }>("items");

    await items.add({ id: "a", value: 1 });
    const got = await items.get("a");

    expect(got).toEqual({ id: "a", value: 1 });
    db.close();
  });
});
```

- [ ] **Step 5: Run the smoke test**

Run: `bun test packages/store/test/smoke.test.ts`
Expected: PASS — 1 test. This proves the Dexie/fake-indexeddb/Bun toolchain works.

If it FAILS to open the database or `indexedDB is not defined`: confirm the very first line is `import "fake-indexeddb/auto";` (it must run before Dexie is imported/used). If it still fails after that, STOP and report BLOCKED with the exact error — do not work around it silently; the controller needs to know before the rest of the plan is built on this assumption.

- [ ] **Step 6: Commit**

```bash
git add packages/store/package.json packages/store/tsconfig.json packages/store/test/smoke.test.ts bun.lock
git commit -m "chore(store): scaffold @subtracker/store and prove dexie runs under bun"
```

---

### Task 2: Subscription domain types

**Files:**
- Create: `packages/store/src/types.ts`

Types only; exercised by the tests in Tasks 4–7.

- [ ] **Step 1: Write the types**

```ts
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
```

- [ ] **Step 2: Commit**

```bash
git add packages/store/src/types.ts
git commit -m "feat(store): add Subscription data model types"
```

---

### Task 3: Dexie database definition

**Files:**
- Create: `packages/store/src/db.ts`
- Test: `packages/store/test/db.test.ts`

- [ ] **Step 1: Write the failing test** `packages/store/test/db.test.ts`

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test packages/store/test/db.test.ts`
Expected: FAIL — cannot resolve `../src/db`.

- [ ] **Step 3: Write the database** `packages/store/src/db.ts`

```ts
// packages/store/src/db.ts
import Dexie, { type Table } from "dexie";
import type { Subscription } from "./types";

/** IndexedDB database for the subscription tracker (on-device source of truth). */
export class SubTrackerDB extends Dexie {
  subscriptions!: Table<Subscription, string>;

  constructor(name = "subtracker") {
    super(name);
    this.version(1).stores({
      // Primary key `id`; secondary indexes for the common filters/sorts.
      subscriptions: "id, status, category, updatedAt",
    });
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test packages/store/test/db.test.ts`
Expected: PASS — 2 tests.

- [ ] **Step 5: Commit**

```bash
git add packages/store/src/db.ts packages/store/test/db.test.ts
git commit -m "feat(store): define Dexie database schema and indexes"
```

---

### Task 4: Repository — `create` and `get`

**Files:**
- Create: `packages/store/src/repository.ts`
- Test: `packages/store/test/repository.test.ts`

- [ ] **Step 1: Write the failing test** `packages/store/test/repository.test.ts`

```ts
import "fake-indexeddb/auto";
import { describe, test, expect } from "bun:test";
import { SubTrackerDB } from "../src/db";
import { SubscriptionRepository } from "../src/repository";
import type { NewSubscription, RepoDeps } from "../src/types";

/** An increasing clock so updatedAt strictly advances; ids are sequential. */
function fakeDeps(): RepoDeps {
  let t = Date.UTC(2024, 0, 1, 0, 0, 0);
  let n = 0;
  return {
    now: () => new Date((t += 1000)).toISOString(),
    genId: () => `id-${++n}`,
  };
}

function makeRepo(deps?: Partial<RepoDeps>) {
  const db = new SubTrackerDB(`repo-${crypto.randomUUID()}`);
  return new SubscriptionRepository(db, deps);
}

const sample: NewSubscription = {
  name: "Netflix",
  cost: 15.49,
  currency: "USD",
  intervalUnit: "month",
  intervalCount: 1,
  anchorDate: "2024-01-31",
  category: "Streaming",
};

describe("SubscriptionRepository.create / get", () => {
  test("creates a record with id, defaults, seeded cost history, and equal timestamps", async () => {
    const repo = makeRepo(fakeDeps());
    const created = await repo.create(sample);

    expect(created.id).toBe("id-1");
    expect(created.status).toBe("active");
    expect(created.reminderConfig).toEqual({ enabled: false, daysBefore: 3 });
    expect(created.costHistory).toEqual([
      { cost: 15.49, currency: "USD", effectiveFrom: "2024-01-31" },
    ]);
    // create() reads the clock once, so createdAt === updatedAt.
    expect(created.createdAt).toBe(created.updatedAt);
  });

  test("round-trips through get()", async () => {
    const repo = makeRepo(fakeDeps());
    const created = await repo.create(sample);
    const fetched = await repo.get(created.id);
    expect(fetched).toEqual(created);
  });

  test("get() returns undefined for an unknown id", async () => {
    const repo = makeRepo(fakeDeps());
    expect(await repo.get("nope")).toBeUndefined();
  });

  test("honours a provided status and reminderConfig", async () => {
    const repo = makeRepo(fakeDeps());
    const created = await repo.create({
      ...sample,
      status: "trial",
      trialEndDate: "2024-02-14",
      reminderConfig: { enabled: true, daysBefore: 7 },
    });
    expect(created.status).toBe("trial");
    expect(created.trialEndDate).toBe("2024-02-14");
    expect(created.reminderConfig).toEqual({ enabled: true, daysBefore: 7 });
  });

  test("rejects an empty name", async () => {
    const repo = makeRepo(fakeDeps());
    await expect(repo.create({ ...sample, name: "  " })).rejects.toThrow(/name/);
  });

  test("rejects a negative cost", async () => {
    const repo = makeRepo(fakeDeps());
    await expect(repo.create({ ...sample, cost: -1 })).rejects.toThrow(/cost/);
  });

  test("rejects an empty currency", async () => {
    const repo = makeRepo(fakeDeps());
    await expect(repo.create({ ...sample, currency: "" })).rejects.toThrow(/currency/);
  });

  test("rejects an invalid billing cycle (delegates to core)", async () => {
    const repo = makeRepo(fakeDeps());
    await expect(
      repo.create({ ...sample, anchorDate: "2024-13-40" }),
    ).rejects.toThrow(/anchorDate/);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test packages/store/test/repository.test.ts`
Expected: FAIL — cannot resolve `../src/repository`.

- [ ] **Step 3: Write the repository** `packages/store/src/repository.ts`

```ts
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
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test packages/store/test/repository.test.ts`
Expected: PASS — 8 tests.

- [ ] **Step 5: Commit**

```bash
git add packages/store/src/repository.ts packages/store/test/repository.test.ts
git commit -m "feat(store): repository create and get with validation"
```

---

### Task 5: Repository — `list` and `update` (with cost-history tracking)

**Files:**
- Modify: `packages/store/src/repository.ts`
- Test: `packages/store/test/repository.test.ts` (append)

- [ ] **Step 1: Append the failing tests** to `packages/store/test/repository.test.ts`

```ts
describe("SubscriptionRepository.list / update", () => {
  test("list() returns all stored subscriptions", async () => {
    const repo = makeRepo(fakeDeps());
    await repo.create(sample);
    await repo.create({ ...sample, name: "Spotify" });
    const all = await repo.list();
    expect(all).toHaveLength(2);
    expect(all.map((s) => s.name).sort()).toEqual(["Netflix", "Spotify"]);
  });

  test("update() merges a patch and advances updatedAt", async () => {
    const repo = makeRepo(fakeDeps());
    const created = await repo.create(sample);
    const updated = await repo.update(created.id, { name: "Netflix Premium" });

    expect(updated.name).toBe("Netflix Premium");
    expect(updated.createdAt).toBe(created.createdAt);
    expect(updated.updatedAt > created.updatedAt).toBe(true);
    // No price change → cost history is untouched.
    expect(updated.costHistory).toEqual(created.costHistory);
  });

  test("update() appends a cost-history entry when the price changes", async () => {
    const repo = makeRepo(fakeDeps());
    const created = await repo.create(sample); // cost 15.49 effectiveFrom 2024-01-31
    const updated = await repo.update(created.id, { cost: 17.99 });

    expect(updated.cost).toBe(17.99);
    expect(updated.costHistory).toHaveLength(2);
    expect(updated.costHistory[0]).toEqual({
      cost: 15.49,
      currency: "USD",
      effectiveFrom: "2024-01-31",
    });
    expect(updated.costHistory[1]?.cost).toBe(17.99);
    // effectiveFrom of the new entry is the calendar-date portion of now().
    expect(updated.costHistory[1]?.effectiveFrom).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test("update() appends a cost-history entry when the currency changes", async () => {
    const repo = makeRepo(fakeDeps());
    const created = await repo.create(sample);
    const updated = await repo.update(created.id, { currency: "EUR" });
    expect(updated.costHistory).toHaveLength(2);
    expect(updated.costHistory[1]).toMatchObject({ cost: 15.49, currency: "EUR" });
  });

  test("update() persists the change (visible via get)", async () => {
    const repo = makeRepo(fakeDeps());
    const created = await repo.create(sample);
    await repo.update(created.id, { notes: "shared with family" });
    const fetched = await repo.get(created.id);
    expect(fetched?.notes).toBe("shared with family");
  });

  test("update() rejects an unknown id", async () => {
    const repo = makeRepo(fakeDeps());
    await expect(repo.update("nope", { name: "X" })).rejects.toThrow(/not found/);
  });

  test("update() re-validates: rejects an invalid anchorDate", async () => {
    const repo = makeRepo(fakeDeps());
    const created = await repo.create(sample);
    await expect(
      repo.update(created.id, { anchorDate: "2024-02-30" }),
    ).rejects.toThrow(/anchorDate/);
  });
});
```

Note on the invalid-date case: `2024-02-30` passes the `YYYY-MM-DD` regex but is not a real day, so Luxon's `parseAnchor` (inside `validateCycle`) reports it invalid and throws `/anchorDate/`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `bun test packages/store/test/repository.test.ts`
Expected: FAIL — `repo.list` / `repo.update` are not functions.

- [ ] **Step 3: Add `list` and `update`** to the `SubscriptionRepository` class in `packages/store/src/repository.ts` (insert after the `get` method, before the closing brace of the class)

```ts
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

    const ts = this.deps.now();
    const costChanged = patch.cost !== undefined && patch.cost !== existing.cost;
    const currencyChanged =
      patch.currency !== undefined && patch.currency !== existing.currency;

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
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `bun test packages/store/test/repository.test.ts`
Expected: PASS — all create/get tests plus the 7 new list/update tests.

- [ ] **Step 5: Commit**

```bash
git add packages/store/src/repository.ts packages/store/test/repository.test.ts
git commit -m "feat(store): repository list and update with cost-history tracking"
```

---

### Task 6: Repository — `setStatus` and `remove`

**Files:**
- Modify: `packages/store/src/repository.ts`
- Test: `packages/store/test/repository.test.ts` (append)

- [ ] **Step 1: Append the failing tests** to `packages/store/test/repository.test.ts`

```ts
describe("SubscriptionRepository.setStatus / remove", () => {
  test("setStatus() changes status and advances updatedAt", async () => {
    const repo = makeRepo(fakeDeps());
    const created = await repo.create(sample);
    const paused = await repo.setStatus(created.id, "paused");
    expect(paused.status).toBe("paused");
    expect(paused.updatedAt > created.updatedAt).toBe(true);
  });

  test("remove() deletes a subscription", async () => {
    const repo = makeRepo(fakeDeps());
    const created = await repo.create(sample);
    await repo.remove(created.id);
    expect(await repo.get(created.id)).toBeUndefined();
    expect(await repo.list()).toHaveLength(0);
  });

  test("remove() of an unknown id is a no-op (does not throw)", async () => {
    const repo = makeRepo(fakeDeps());
    await expect(repo.remove("nope")).resolves.toBeUndefined();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `bun test packages/store/test/repository.test.ts`
Expected: FAIL — `repo.setStatus` / `repo.remove` are not functions.

- [ ] **Step 3: Add `setStatus` and `remove`** to the `SubscriptionRepository` class in `packages/store/src/repository.ts` (after `update`, before the closing brace)

```ts
  async setStatus(
    id: string,
    status: SubscriptionStatus,
  ): Promise<Subscription> {
    return this.update(id, { status });
  }

  async remove(id: string): Promise<void> {
    await this.db.subscriptions.delete(id);
  }
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `bun test packages/store/test/repository.test.ts`
Expected: PASS — all repository tests (create/get + list/update + setStatus/remove).

- [ ] **Step 5: Commit**

```bash
git add packages/store/src/repository.ts packages/store/test/repository.test.ts
git commit -m "feat(store): repository setStatus and remove"
```

---

### Task 7: Projection helpers (bridge to `@subtracker/core`)

These are pure functions (no db) that compute charge dates for a stored subscription. `nextChargeDate` is never persisted — this is where it is derived.

**Files:**
- Create: `packages/store/src/projections.ts`
- Test: `packages/store/test/projections.test.ts`

- [ ] **Step 1: Write the failing test** `packages/store/test/projections.test.ts`

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test packages/store/test/projections.test.ts`
Expected: FAIL — cannot resolve `../src/projections`.

- [ ] **Step 3: Write the projections** `packages/store/src/projections.ts`

```ts
// packages/store/src/projections.ts
import { nextChargeOnOrAfter, upcomingCharges } from "@subtracker/core";
import type { Subscription } from "./types";

function cycleOf(sub: Subscription) {
  return {
    anchorDate: sub.anchorDate,
    intervalUnit: sub.intervalUnit,
    intervalCount: sub.intervalCount,
  };
}

/** The next charge date (`YYYY-MM-DD`) on or after `from` for this subscription. */
export function nextChargeFor(sub: Subscription, from: string): string {
  return nextChargeOnOrAfter(cycleOf(sub), from);
}

/** The next `count` charge dates on or after `from` for this subscription. */
export function upcomingChargesFor(
  sub: Subscription,
  from: string,
  count: number,
): string[] {
  return upcomingCharges(cycleOf(sub), from, count);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test packages/store/test/projections.test.ts`
Expected: PASS — 3 tests.

- [ ] **Step 5: Commit**

```bash
git add packages/store/src/projections.ts packages/store/test/projections.test.ts
git commit -m "feat(store): projection helpers bridging subscriptions to the date engine"
```

---

### Task 8: Public barrel + full verification

**Files:**
- Create: `packages/store/src/index.ts`
- Test: `packages/store/test/index.test.ts`

- [ ] **Step 1: Write the failing test** `packages/store/test/index.test.ts`

```ts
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

    // Type-only references so unused-import checks see them exercised.
    const _patch: SubscriptionPatch = { name: "x" };
    const _status: SubscriptionStatus = "active";
    const _reminder: ReminderConfig = { enabled: false, daysBefore: 3 };
    const _entry: CostHistoryEntry = { cost: 1, currency: "USD", effectiveFrom: "2024-01-01" };
    const _deps: Partial<RepoDeps> = {};
    const _sub: Subscription = created;
    expect([_patch, _status, _reminder, _entry, _deps, _sub]).toBeDefined();
    db.close();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test packages/store/test/index.test.ts`
Expected: FAIL — `@subtracker/store` cannot resolve `.` (no `src/index.ts`).

- [ ] **Step 3: Write the barrel** `packages/store/src/index.ts`

```ts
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
export { SubTrackerDB } from "./db";
export { SubscriptionRepository } from "./repository";
export { nextChargeFor, upcomingChargesFor } from "./projections";
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test packages/store/test/index.test.ts`
Expected: PASS.

(If `@subtracker/store` fails to resolve, run `bun install` once to refresh the workspace link, then retry — and report that this was needed.)

- [ ] **Step 5: Run the full suite and type check**

Run:
```bash
bun test && bun x tsc -p packages/store/tsconfig.json && bun x tsc -p packages/core/tsconfig.json
```
Expected: every test across both packages passes, and neither `tsc` invocation reports an error line. (A wrapper may print a non-zero exit alongside "No errors found"; judge by whether actual error lines appear.)

- [ ] **Step 6: Commit**

```bash
git add packages/store/src/index.ts packages/store/test/index.test.ts
git commit -m "feat(store): expose public @subtracker/store barrel"
```

---

## Self-Review

**Spec coverage (this plan's slice of Stage 1):**
- Local store / offline source of truth (IndexedDB via Dexie) → `db.ts` (Task 3). ✓
- Full `Subscription` data model from the design (serviceId, cost, currency, interval, anchorDate, status, trialEndDate, category, paymentLabel "label only", notes, reminderConfig, costHistory, createdAt/updatedAt) → `types.ts` (Task 2). ✓
- CRUD → create/get (Task 4), list/update (Task 5), setStatus/remove (Task 6). ✓
- `costHistory[]` powering future price-hike detection → seeded on create, appended on cost/currency change in update (Tasks 4–5). ✓
- `nextChargeDate` computed, never stored → `projections.ts` derives it via `@subtracker/core` (Task 7). ✓
- `updatedAt` drives sync → bumped on every update via the injectable clock (Task 5); the `updatedAt` index exists for the future sync diff (Task 3). ✓
- *Deferred (correctly out of scope):* the service catalog + FX (Plan 3), UI/CSV (Plan 4), and the actual sync engine + reminders (Stage 2). `serviceId` is modelled now but the catalog it references comes in Plan 3.

**Placeholder scan:** No TBD/TODO/"handle errors" — every code step is complete; every run step states the command and expected result.

**Type consistency:** `Subscription`, `NewSubscription`, `SubscriptionPatch`, `SubscriptionStatus`, `ReminderConfig`, `CostHistoryEntry`, `RepoDeps` are defined once in `types.ts` and re-exported by name in `index.ts`. Method names are stable: `create`, `get`, `list`, `update`, `setStatus`, `remove`. `RepoDeps.now`/`genId`, `SubTrackerDB.subscriptions`, and the helper names `assertValidFields` / `cycleOf` / `nextChargeFor` / `upcomingChargesFor` match across tasks. The repository is constructed `(db, deps?)` everywhere. `validateCycle` is consumed from `@subtracker/core` exactly as that package exports it. The clock is read once per `create`/`update` so `createdAt === updatedAt` on create and `effectiveFrom` shares the timestamp used for `updatedAt`.
```
