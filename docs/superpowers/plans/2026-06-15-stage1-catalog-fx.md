# Stage 1 — Service Catalog & FX/Currency Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship two pure leaf packages: `@subtracker/catalog` (a bundled service library powering two-tap entry + cancel links) and `@subtracker/fx` (currency conversion + multi-currency aggregation over a bundled rate snapshot with graceful fallback).

**Architecture:** Two new Bun workspace packages under `packages/`, both dependency-free and I/O-free (pure data + functions), each tested in isolation. `catalog` bundles a curated `SERVICES` dataset and exposes lookup/search. `fx` bundles a `DEFAULT_RATES` snapshot (base USD, `asOf` date) and exposes `convert` + `sumInCurrency`; a missing rate degrades gracefully (flagged, never silently mis-converted). Live rate fetching is intentionally deferred to Stage 2.

**Tech Stack:** Bun (runtime + `bun:test`), TypeScript. No third-party runtime deps.

---

## Why this decomposition

Plan 3 of four Stage-1 sub-plans: (1) foundation + billing engine ✅, (2) Dexie store + CRUD ✅, **(3) catalog + FX ← this**, (4) UI. The UI (Plan 4) composes `store` + `core` + these two packages. They are leaf utilities (like `core`): no dependency on `store`, so the dependency graph stays acyclic.

**Explicitly out of scope (deferred):** live exchange-rate fetching/caching from a network source (Stage 2 server concern); service logo/icon assets (UI concern — the field is modelled, unpopulated); interval→annual cost normalization (pure cycle math — added to `@subtracker/core` in Plan 4 alongside the dashboard totals).

## File Structure

```
packages/catalog/
  package.json          # @subtracker/catalog — no deps
  tsconfig.json         # extends ../../tsconfig.base.json, noEmit
  src/
    types.ts            # CatalogService
    data.ts             # SERVICES: CatalogService[] (curated seed)
    lookup.ts           # getServiceById / searchServices / listCategories
    index.ts            # barrel
  test/
    data.test.ts        # seed integrity (unique ids, required fields)
    lookup.test.ts
    index.test.ts

packages/fx/
  package.json          # @subtracker/fx — no deps
  tsconfig.json         # extends ../../tsconfig.base.json, noEmit
  src/
    types.ts            # CurrencyCode, RateTable, ConversionResult, Money
    data.ts             # DEFAULT_RATES: RateTable (base USD)
    convert.ts          # convert()
    aggregate.ts        # sumInCurrency()
    index.ts            # barrel
  test/
    data.test.ts        # rate snapshot integrity
    convert.test.ts
    aggregate.test.ts
    index.test.ts
```

Note: catalog/fx tests are pure and do not use IndexedDB. The repo-root `bunfig.toml` test preload (`fake-indexeddb/auto`) still runs for any `bun test`; that is harmless for these pure tests. Run tests from the repo ROOT.

---

### Task 1: Scaffold `@subtracker/catalog` + types + seed data

**Files:**
- Create: `packages/catalog/package.json`
- Create: `packages/catalog/tsconfig.json`
- Create: `packages/catalog/src/types.ts`
- Create: `packages/catalog/src/data.ts`
- Test: `packages/catalog/test/data.test.ts`

- [ ] **Step 1: Create `packages/catalog/package.json`**

```json
{
  "name": "@subtracker/catalog",
  "version": "0.0.0",
  "type": "module",
  "main": "./src/index.ts",
  "module": "./src/index.ts",
  "types": "./src/index.ts",
  "exports": {
    ".": "./src/index.ts"
  }
}
```

- [ ] **Step 2: Create `packages/catalog/tsconfig.json`**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "noEmit": true
  },
  "include": ["src", "test"]
}
```

- [ ] **Step 3: Refresh the workspace**

Run (repo root): `bun install`
Expected: `@subtracker/catalog` is linked into the workspace; exit 0.

- [ ] **Step 4: Create `packages/catalog/src/types.ts`**

```ts
// packages/catalog/src/types.ts

/** A known subscription service, used for two-tap entry and cancel links. */
export interface CatalogService {
  /** Stable kebab-case slug, e.g. "netflix". Referenced by Subscription.serviceId. */
  id: string;
  name: string;
  /** Default category suggested when adding this service. */
  category: string;
  /** Deep link to the provider's cancel/manage page, when known. */
  cancelUrl?: string;
  /** Logo asset slug or URL. Populated when UI assets are added (not yet). */
  logo?: string;
}
```

- [ ] **Step 5: Create `packages/catalog/src/data.ts`**

```ts
// packages/catalog/src/data.ts
import type { CatalogService } from "./types";

/**
 * Curated seed of popular services. Intentionally small for v1; the shape is
 * designed to scale toward a large library later. Logos are added with UI assets.
 */
export const SERVICES: CatalogService[] = [
  { id: "netflix", name: "Netflix", category: "Streaming", cancelUrl: "https://www.netflix.com/cancelplan" },
  { id: "disney-plus", name: "Disney+", category: "Streaming", cancelUrl: "https://www.disneyplus.com/account/subscription" },
  { id: "youtube-premium", name: "YouTube Premium", category: "Streaming", cancelUrl: "https://www.youtube.com/paid_memberships" },
  { id: "hulu", name: "Hulu", category: "Streaming", cancelUrl: "https://secure.hulu.com/account" },
  { id: "amazon-prime", name: "Amazon Prime", category: "Streaming", cancelUrl: "https://www.amazon.com/gp/primecentral" },
  { id: "apple-tv-plus", name: "Apple TV+", category: "Streaming", cancelUrl: "https://support.apple.com/billing" },
  { id: "hbo-max", name: "HBO Max", category: "Streaming", cancelUrl: "https://www.max.com/account" },
  { id: "spotify", name: "Spotify", category: "Music", cancelUrl: "https://www.spotify.com/account/subscription/" },
  { id: "adobe-cc", name: "Adobe Creative Cloud", category: "Software", cancelUrl: "https://account.adobe.com/plans" },
  { id: "microsoft-365", name: "Microsoft 365", category: "Software", cancelUrl: "https://account.microsoft.com/services" },
  { id: "notion", name: "Notion", category: "Software", cancelUrl: "https://www.notion.so/help/cancel-subscription" },
  { id: "dropbox", name: "Dropbox", category: "Software", cancelUrl: "https://www.dropbox.com/account/plan" },
  { id: "github", name: "GitHub", category: "Software", cancelUrl: "https://github.com/settings/billing" },
  { id: "google-one", name: "Google One", category: "Software", cancelUrl: "https://one.google.com/settings" },
  { id: "peloton", name: "Peloton", category: "Fitness", cancelUrl: "https://www.onepeloton.com/membership" },
  { id: "nyt", name: "The New York Times", category: "News", cancelUrl: "https://www.nytimes.com/subscription" },
];
```

- [ ] **Step 6: Write the seed-integrity test** `packages/catalog/test/data.test.ts`

```ts
import { describe, test, expect } from "bun:test";
import { SERVICES } from "../src/data";

describe("SERVICES seed integrity", () => {
  test("is non-empty", () => {
    expect(SERVICES.length).toBeGreaterThan(0);
  });

  test("every entry has non-empty id, name, and category", () => {
    for (const s of SERVICES) {
      expect(s.id.trim()).not.toBe("");
      expect(s.name.trim()).not.toBe("");
      expect(s.category.trim()).not.toBe("");
    }
  });

  test("ids are unique", () => {
    const ids = SERVICES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("ids are kebab-case slugs", () => {
    for (const s of SERVICES) {
      expect(s.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
  });

  test("cancelUrl, when present, is an https URL", () => {
    for (const s of SERVICES) {
      if (s.cancelUrl !== undefined) {
        expect(s.cancelUrl).toMatch(/^https:\/\//);
      }
    }
  });
});
```

- [ ] **Step 7: Run the test**

Run: `bun test packages/catalog/test/data.test.ts`
Expected: PASS — 5 tests.

- [ ] **Step 8: Commit**

```bash
git add packages/catalog/package.json packages/catalog/tsconfig.json packages/catalog/src/types.ts packages/catalog/src/data.ts packages/catalog/test/data.test.ts bun.lock
git commit -m "feat(catalog): scaffold @subtracker/catalog with seed service data"
```

(If `bun install` did not change `bun.lock`, omit it from the `git add`.)

---

### Task 2: Catalog lookup & search

**Files:**
- Create: `packages/catalog/src/lookup.ts`
- Test: `packages/catalog/test/lookup.test.ts`

- [ ] **Step 1: Write the failing test** `packages/catalog/test/lookup.test.ts`

```ts
import { describe, test, expect } from "bun:test";
import {
  getServiceById,
  searchServices,
  listCategories,
} from "../src/lookup";

describe("getServiceById", () => {
  test("returns the matching service", () => {
    expect(getServiceById("netflix")?.name).toBe("Netflix");
  });

  test("returns undefined for an unknown id", () => {
    expect(getServiceById("nope")).toBeUndefined();
  });
});

describe("searchServices", () => {
  test("finds a service by name substring", () => {
    const results = searchServices("netflix");
    expect(results[0]?.id).toBe("netflix");
  });

  test("is case-insensitive", () => {
    expect(searchServices("NETFLIX")[0]?.id).toBe("netflix");
  });

  test("matches a substring that is not a prefix", () => {
    expect(searchServices("prime").map((s) => s.id)).toContain("amazon-prime");
  });

  test("ranks prefix matches ahead of mere substring matches", () => {
    // "YouTube Premium" is the only name starting with "y"; others (e.g.
    // Spotify, Disney+) merely contain it, so YouTube must come first.
    const results = searchServices("y");
    expect(results[0]?.id).toBe("youtube-premium");
    expect(results.length).toBeGreaterThan(1);
  });

  test("respects the limit", () => {
    expect(searchServices("o", 2)).toHaveLength(2);
  });

  test("returns an empty array for a blank query", () => {
    expect(searchServices("   ")).toEqual([]);
  });
});

describe("listCategories", () => {
  test("returns distinct categories sorted alphabetically", () => {
    expect(listCategories()).toEqual([
      "Fitness",
      "Music",
      "News",
      "Software",
      "Streaming",
    ]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test packages/catalog/test/lookup.test.ts`
Expected: FAIL — cannot resolve `../src/lookup`.

- [ ] **Step 3: Write the implementation** `packages/catalog/src/lookup.ts`

```ts
// packages/catalog/src/lookup.ts
import { SERVICES } from "./data";
import type { CatalogService } from "./types";

/** Look up a service by its exact id. */
export function getServiceById(id: string): CatalogService | undefined {
  return SERVICES.find((s) => s.id === id);
}

/**
 * Case-insensitive name search. Services whose name *starts with* the query
 * rank ahead of those that merely *contain* it; ties break alphabetically.
 * A blank query returns no results. `limit` caps the result count.
 */
export function searchServices(query: string, limit = 10): CatalogService[] {
  const q = query.trim().toLowerCase();
  if (q === "") {
    return [];
  }

  const matches = SERVICES.filter((s) => s.name.toLowerCase().includes(q));
  matches.sort((a, b) => {
    const aPrefix = a.name.toLowerCase().startsWith(q) ? 0 : 1;
    const bPrefix = b.name.toLowerCase().startsWith(q) ? 0 : 1;
    if (aPrefix !== bPrefix) {
      return aPrefix - bPrefix;
    }
    return a.name.localeCompare(b.name);
  });

  return matches.slice(0, limit);
}

/** The distinct service categories, sorted alphabetically. */
export function listCategories(): string[] {
  return [...new Set(SERVICES.map((s) => s.category))].sort();
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test packages/catalog/test/lookup.test.ts`
Expected: PASS — all tests.

- [ ] **Step 5: Commit**

```bash
git add packages/catalog/src/lookup.ts packages/catalog/test/lookup.test.ts
git commit -m "feat(catalog): service lookup, ranked search, and categories"
```

---

### Task 3: Catalog barrel

**Files:**
- Create: `packages/catalog/src/index.ts`
- Test: `packages/catalog/test/index.test.ts`

- [ ] **Step 1: Write the failing test** `packages/catalog/test/index.test.ts`

```ts
import { describe, test, expect } from "bun:test";
import {
  SERVICES,
  getServiceById,
  searchServices,
  listCategories,
} from "@subtracker/catalog";
import type { CatalogService } from "@subtracker/catalog";

describe("public API surface", () => {
  test("exports are wired through the package entry point", () => {
    expect(SERVICES.length).toBeGreaterThan(0);
    expect(getServiceById("netflix")?.name).toBe("Netflix");
    expect(searchServices("spot")[0]?.id).toBe("spotify");
    expect(listCategories()).toContain("Streaming");
    const _typed: CatalogService = SERVICES[0]!;
    expect(_typed.id).toBeString();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test packages/catalog/test/index.test.ts`
Expected: FAIL — `@subtracker/catalog` cannot resolve `.` (no `src/index.ts`).

- [ ] **Step 3: Write the barrel** `packages/catalog/src/index.ts`

```ts
// packages/catalog/src/index.ts
export type { CatalogService } from "./types";
export { SERVICES } from "./data";
export { getServiceById, searchServices, listCategories } from "./lookup";
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test packages/catalog/test/index.test.ts`
Expected: PASS. (If `@subtracker/catalog` fails to resolve, run `bun install` once and retry; report if needed.)

- [ ] **Step 5: Commit**

```bash
git add packages/catalog/src/index.ts packages/catalog/test/index.test.ts
git commit -m "feat(catalog): expose public @subtracker/catalog barrel"
```

---

### Task 4: Scaffold `@subtracker/fx` + types + rate snapshot

**Files:**
- Create: `packages/fx/package.json`
- Create: `packages/fx/tsconfig.json`
- Create: `packages/fx/src/types.ts`
- Create: `packages/fx/src/data.ts`
- Test: `packages/fx/test/data.test.ts`

- [ ] **Step 1: Create `packages/fx/package.json`**

```json
{
  "name": "@subtracker/fx",
  "version": "0.0.0",
  "type": "module",
  "main": "./src/index.ts",
  "module": "./src/index.ts",
  "types": "./src/index.ts",
  "exports": {
    ".": "./src/index.ts"
  }
}
```

- [ ] **Step 2: Create `packages/fx/tsconfig.json`**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "noEmit": true
  },
  "include": ["src", "test"]
}
```

- [ ] **Step 3: Refresh the workspace**

Run (repo root): `bun install`
Expected: `@subtracker/fx` linked; exit 0.

- [ ] **Step 4: Create `packages/fx/src/types.ts`**

```ts
// packages/fx/src/types.ts

/** ISO 4217 currency code, e.g. "USD". */
export type CurrencyCode = string;

/** A snapshot of exchange rates relative to a single base currency. */
export interface RateTable {
  base: CurrencyCode;
  /** Calendar date `YYYY-MM-DD` the rates were captured ("rates as of"). */
  asOf: string;
  /** Units of each currency per 1 unit of `base`. Includes base itself = 1. */
  rates: Record<CurrencyCode, number>;
}

/** The outcome of a conversion. `fallback` is true when a rate was missing. */
export interface ConversionResult {
  /** Converted amount in the target currency, or the original amount on fallback. */
  amount: number;
  /** True when a needed rate was missing and no conversion was applied. */
  fallback: boolean;
}

/** A monetary amount in a specific currency. */
export interface Money {
  amount: number;
  currency: CurrencyCode;
}
```

- [ ] **Step 5: Create `packages/fx/src/data.ts`**

```ts
// packages/fx/src/data.ts
import type { RateTable } from "./types";

/**
 * Bundled offline rate snapshot (base USD). Used as the graceful-fallback
 * source; live fetching is a Stage-2 enhancement. Rates are approximate.
 */
export const DEFAULT_RATES: RateTable = {
  base: "USD",
  asOf: "2026-06-01",
  rates: {
    USD: 1,
    EUR: 0.92,
    GBP: 0.79,
    JPY: 155,
    INR: 83,
    CAD: 1.37,
    AUD: 1.5,
  },
};
```

- [ ] **Step 6: Write the snapshot-integrity test** `packages/fx/test/data.test.ts`

```ts
import { describe, test, expect } from "bun:test";
import { DEFAULT_RATES } from "../src/data";

describe("DEFAULT_RATES integrity", () => {
  test("includes the base currency at rate 1", () => {
    expect(DEFAULT_RATES.rates[DEFAULT_RATES.base]).toBe(1);
  });

  test("asOf is a YYYY-MM-DD calendar date", () => {
    expect(DEFAULT_RATES.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test("every rate is a positive finite number", () => {
    for (const rate of Object.values(DEFAULT_RATES.rates)) {
      expect(Number.isFinite(rate)).toBe(true);
      expect(rate).toBeGreaterThan(0);
    }
  });
});
```

- [ ] **Step 7: Run the test**

Run: `bun test packages/fx/test/data.test.ts`
Expected: PASS — 3 tests.

- [ ] **Step 8: Commit**

```bash
git add packages/fx/package.json packages/fx/tsconfig.json packages/fx/src/types.ts packages/fx/src/data.ts packages/fx/test/data.test.ts bun.lock
git commit -m "feat(fx): scaffold @subtracker/fx with bundled rate snapshot"
```

(If `bun install` did not change `bun.lock`, omit it from the `git add`.)

---

### Task 5: Currency conversion

**Files:**
- Create: `packages/fx/src/convert.ts`
- Test: `packages/fx/test/convert.test.ts`

- [ ] **Step 1: Write the failing test** `packages/fx/test/convert.test.ts`

```ts
import { describe, test, expect } from "bun:test";
import { convert } from "../src/convert";
import { DEFAULT_RATES } from "../src/data";

const T = DEFAULT_RATES; // base USD; EUR 0.92, GBP 0.79

describe("convert", () => {
  test("same currency is a no-op", () => {
    expect(convert(100, "USD", "USD", T)).toEqual({ amount: 100, fallback: false });
  });

  test("same non-base currency is a no-op", () => {
    expect(convert(50, "EUR", "EUR", T)).toEqual({ amount: 50, fallback: false });
  });

  test("base to a quote currency", () => {
    const r = convert(100, "USD", "EUR", T);
    expect(r.fallback).toBe(false);
    expect(r.amount).toBeCloseTo(92, 6);
  });

  test("quote currency back to base", () => {
    const r = convert(92, "EUR", "USD", T);
    expect(r.fallback).toBe(false);
    expect(r.amount).toBeCloseTo(100, 6);
  });

  test("cross-currency via the base", () => {
    // 100 EUR -> USD (100/0.92) -> GBP (*0.79)
    const r = convert(100, "EUR", "GBP", T);
    expect(r.fallback).toBe(false);
    expect(r.amount).toBeCloseTo((100 / 0.92) * 0.79, 6);
  });

  test("unknown target currency falls back to the original amount", () => {
    expect(convert(100, "USD", "XYZ", T)).toEqual({ amount: 100, fallback: true });
  });

  test("unknown source currency falls back to the original amount", () => {
    expect(convert(100, "XYZ", "USD", T)).toEqual({ amount: 100, fallback: true });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test packages/fx/test/convert.test.ts`
Expected: FAIL — cannot resolve `../src/convert`.

- [ ] **Step 3: Write the implementation** `packages/fx/src/convert.ts`

```ts
// packages/fx/src/convert.ts
import type { ConversionResult, CurrencyCode, RateTable } from "./types";

/**
 * Convert `amount` from one currency to another using `table`.
 * Rates are "units of currency per 1 unit of base", so we route through the
 * base: amountInBase = amount / rate[from]; result = amountInBase * rate[to].
 * If either rate is missing, returns the original amount with fallback=true.
 */
export function convert(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  table: RateTable,
): ConversionResult {
  if (from === to) {
    return { amount, fallback: false };
  }

  const fromRate = table.rates[from];
  const toRate = table.rates[to];
  if (fromRate === undefined || toRate === undefined) {
    return { amount, fallback: true };
  }

  const amountInBase = amount / fromRate;
  return { amount: amountInBase * toRate, fallback: false };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test packages/fx/test/convert.test.ts`
Expected: PASS — 7 tests.

- [ ] **Step 5: Commit**

```bash
git add packages/fx/src/convert.ts packages/fx/test/convert.test.ts
git commit -m "feat(fx): currency conversion with graceful fallback"
```

---

### Task 6: Multi-currency aggregation

**Files:**
- Create: `packages/fx/src/aggregate.ts`
- Test: `packages/fx/test/aggregate.test.ts`

- [ ] **Step 1: Write the failing test** `packages/fx/test/aggregate.test.ts`

```ts
import { describe, test, expect } from "bun:test";
import { sumInCurrency } from "../src/aggregate";
import { DEFAULT_RATES } from "../src/data";
import type { Money } from "../src/types";

const T = DEFAULT_RATES;

describe("sumInCurrency", () => {
  test("sums same-currency amounts", () => {
    const items: Money[] = [
      { amount: 10, currency: "USD" },
      { amount: 15, currency: "USD" },
    ];
    expect(sumInCurrency(items, "USD", T)).toEqual({ total: 25, missing: [] });
  });

  test("converts mixed currencies into the target", () => {
    const items: Money[] = [
      { amount: 100, currency: "USD" },
      { amount: 92, currency: "EUR" }, // -> 100 USD
    ];
    const r = sumInCurrency(items, "USD", T);
    expect(r.missing).toEqual([]);
    expect(r.total).toBeCloseTo(200, 6);
  });

  test("excludes amounts in unknown currencies and reports them", () => {
    const items: Money[] = [
      { amount: 100, currency: "USD" },
      { amount: 10, currency: "XYZ" },
    ];
    const r = sumInCurrency(items, "USD", T);
    expect(r.total).toBeCloseTo(100, 6);
    expect(r.missing).toEqual(["XYZ"]);
  });

  test("deduplicates repeated missing currencies", () => {
    const items: Money[] = [
      { amount: 1, currency: "XYZ" },
      { amount: 2, currency: "XYZ" },
    ];
    const r = sumInCurrency(items, "USD", T);
    expect(r.total).toBe(0);
    expect(r.missing).toEqual(["XYZ"]);
  });

  test("an unknown target currency reports every item as missing", () => {
    const items: Money[] = [{ amount: 100, currency: "USD" }];
    const r = sumInCurrency(items, "XYZ", T);
    expect(r.total).toBe(0);
    expect(r.missing).toEqual(["USD"]);
  });

  test("empty input yields a zero total and no missing", () => {
    expect(sumInCurrency([], "USD", T)).toEqual({ total: 0, missing: [] });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test packages/fx/test/aggregate.test.ts`
Expected: FAIL — cannot resolve `../src/aggregate`.

- [ ] **Step 3: Write the implementation** `packages/fx/src/aggregate.ts`

```ts
// packages/fx/src/aggregate.ts
import { convert } from "./convert";
import type { CurrencyCode, Money, RateTable } from "./types";

export interface SumResult {
  /** Total of all convertible items, expressed in the target currency. */
  total: number;
  /** Distinct currencies that could not be converted (excluded from total). */
  missing: CurrencyCode[];
}

/**
 * Sum monetary amounts into a single target currency. Items whose currency
 * cannot be converted are excluded from the total and listed in `missing`
 * (deduplicated, in first-seen order), so the caller can surface them rather
 * than silently mis-totalling.
 */
export function sumInCurrency(
  items: Money[],
  to: CurrencyCode,
  table: RateTable,
): SumResult {
  let total = 0;
  const missing: CurrencyCode[] = [];

  for (const item of items) {
    const { amount, fallback } = convert(item.amount, item.currency, to, table);
    if (fallback) {
      if (!missing.includes(item.currency)) {
        missing.push(item.currency);
      }
      continue;
    }
    total += amount;
  }

  return { total, missing };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test packages/fx/test/aggregate.test.ts`
Expected: PASS — 6 tests.

- [ ] **Step 5: Commit**

```bash
git add packages/fx/src/aggregate.ts packages/fx/test/aggregate.test.ts
git commit -m "feat(fx): multi-currency aggregation reporting unconvertible currencies"
```

---

### Task 7: FX barrel + full monorepo verification

**Files:**
- Create: `packages/fx/src/index.ts`
- Test: `packages/fx/test/index.test.ts`

- [ ] **Step 1: Write the failing test** `packages/fx/test/index.test.ts`

```ts
import { describe, test, expect } from "bun:test";
import { convert, sumInCurrency, DEFAULT_RATES } from "@subtracker/fx";
import type {
  CurrencyCode,
  RateTable,
  ConversionResult,
  Money,
  SumResult,
} from "@subtracker/fx";

describe("public API surface", () => {
  test("conversion and aggregation work through the package entry point", () => {
    const table: RateTable = DEFAULT_RATES;
    const r: ConversionResult = convert(100, "USD", "EUR", table);
    expect(r.amount).toBeCloseTo(92, 6);

    const items: Money[] = [
      { amount: 10, currency: "USD" },
      { amount: 92, currency: "EUR" },
    ];
    const sum: SumResult = sumInCurrency(items, "USD", table);
    expect(sum.total).toBeCloseTo(110, 6);

    const _code: CurrencyCode = "USD";
    expect(_code).toBe("USD");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test packages/fx/test/index.test.ts`
Expected: FAIL — `@subtracker/fx` cannot resolve `.`.

- [ ] **Step 3: Write the barrel** `packages/fx/src/index.ts`

```ts
// packages/fx/src/index.ts
export type {
  CurrencyCode,
  RateTable,
  ConversionResult,
  Money,
} from "./types";
export type { SumResult } from "./aggregate";
export { DEFAULT_RATES } from "./data";
export { convert } from "./convert";
export { sumInCurrency } from "./aggregate";
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test packages/fx/test/index.test.ts`
Expected: PASS. (If `@subtracker/fx` fails to resolve, run `bun install` once and retry; report if needed.)

- [ ] **Step 5: Full suite + type check for all packages**

Run:
```bash
bun test
bun x tsc -p packages/catalog/tsconfig.json
bun x tsc -p packages/fx/tsconfig.json
bun x tsc -p packages/store/tsconfig.json
bun x tsc -p packages/core/tsconfig.json
```
Expected: every test across the monorepo passes; no `tsc` invocation prints an error line (a wrapper may print a non-zero exit alongside "No errors found" — judge by whether actual error lines appear). Report the total test count.

- [ ] **Step 6: Commit**

```bash
git add packages/fx/src/index.ts packages/fx/test/index.test.ts
git commit -m "feat(fx): expose public @subtracker/fx barrel"
```

---

## Self-Review

**Spec coverage (this plan's slice of Stage 1):**
- Service catalog: bundled JSON of popular services (name, default category, cancellation URL, logo field) → `catalog/data.ts` + `types.ts` (Task 1). ✓
- Two-tap entry support (lookup + ranked search) and cancel links → `catalog/lookup.ts` (Task 2), `cancelUrl` on each service. ✓
- FX/currency: per-sub currency converted to a base; cached rates with a "rates as of" date → `RateTable.asOf` + `DEFAULT_RATES` (Task 4), `convert` (Task 5). ✓
- Graceful fallback (FX failures don't silently corrupt totals) → `ConversionResult.fallback` + `sumInCurrency` `missing` list (Tasks 5–6). ✓
- Multi-currency totals for the dashboard → `sumInCurrency` (Task 6). ✓
- *Deferred (correctly out of scope):* live rate fetching/caching (Stage 2); logo assets (UI/Plan 4 — field modelled, unpopulated); interval→annual normalization (added to `@subtracker/core` in Plan 4).

**Placeholder scan:** No TBD/TODO/"handle errors" — every code step is complete; every run step gives the command and expected result.

**Type consistency:** `CatalogService` defined once (`catalog/types.ts`), re-exported by name. FX types `CurrencyCode`/`RateTable`/`ConversionResult`/`Money` defined in `fx/types.ts`; `SumResult` defined in `fx/aggregate.ts` and re-exported from the barrel (matching where the index test imports it). Function names stable: `getServiceById`/`searchServices`/`listCategories`, `convert`/`sumInCurrency`. `convert` returns `ConversionResult` and `sumInCurrency` consumes that shape (`{amount, fallback}`). `DEFAULT_RATES` is a `RateTable` with `base` present in `rates` at 1 (asserted in Task 4). Rate semantics ("units per 1 base") are applied consistently in `convert` and asserted by the cross-currency test.
