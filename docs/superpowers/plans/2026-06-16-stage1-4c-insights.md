# Stage 1 · Plan 4c — Insights (Dashboard, Calendar, CSV, PWA)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete the Stage-1 MVP — a dashboard with monthly/annualized multi-currency totals + spend-by-category, a calendar/upcoming view of charges, CSV export, a base-currency setting, and PWA manifest polish — composing the already-built `core` (annualization, projection), `fx` (conversion/aggregation), `store`, and `catalog`.

**Architecture:** Pure client-side React on the 4a/4b foundation. All money math is composed from pure helpers: per-subscription annualized cost (`core.annualMultiplier`) → aggregated into a user-chosen base currency (`fx.sumInCurrency`, which already reports unconvertible currencies). Dashboard/calendar/CSV logic lives in pure, unit-tested `lib/` modules; pages are thin. Base currency persists in `localStorage` (local-first), mirroring the theme pattern.

**Tech Stack:** Next 16 App Router, React 19, Tailwind v4 (all from 4a). Tests: `bun:test` + happy-dom + Testing Library. Run tests from repo root (`bun test`); app build `cd apps/web && bun run build`.

**Spec:** `docs/superpowers/specs/2026-06-15-recurr-stage1-ui-design.md`. **Builds on:** 4a (shell/theming/hooks/`getDb`/`getRepo`, `useTheme`), 4b (`formatMoney`, `CURRENCIES`, `statusLabel`, list/form).

---

## APIs this plan composes (verified)
- `@subtracker/core`: `annualMultiplier(cycle): number` (cycle = `{anchorDate, intervalUnit, intervalCount}`; a `Subscription` is structurally assignable).
- `@subtracker/fx`: `sumInCurrency(items: Money[], to: string, table: RateTable): { total: number; missing: string[] }`; `DEFAULT_RATES: RateTable` (has `.asOf`, `.base`); `Money = {amount, currency}`.
- `@subtracker/store`: `nextChargeFor(sub, fromYYYYMMDD)`, `upcomingChargesFor(sub, fromYYYYMMDD, count)`, type `Subscription`.
- `apps/web`: `useSubscriptions()` (live; `undefined` while loading), `formatMoney`, `CURRENCIES`, `statusLabel`, `useTheme`.

## Testing notes
- Data-touching component tests `beforeEach(async () => { await getDb().subscriptions.clear(); localStorage.clear(); })`.
- happy-dom does NOT fire `<form>` onSubmit on button click — not relevant here (no new forms; Settings uses a `<select>` onChange).
- Native `<select>` has implicit ARIA role `combobox`; query selects by accessible name when needed.

## File Structure (added)
```
apps/web/src/
  data/use-base-currency.ts     # localStorage-backed base currency hook
  lib/
    dashboard.ts                # computeDashboard() — pure totals/by-category
    calendar.ts                 # chargesForMonth(), upcomingList() — pure
    csv.ts                      # toCsv() — pure
  components/
    csv-export-button.tsx       # triggers a CSV download (browser)
    month-calendar.tsx          # month grid view
  app/
    page.tsx                    # REPLACED: the dashboard (home)
    calendar/page.tsx           # calendar + upcoming
apps/web/public/
  manifest.webmanifest
  icon.svg
apps/web/test/                  # matching *.test.ts(x)
```

---

### Task 1: Base-currency setting

**Files:** Create `apps/web/src/data/use-base-currency.ts`; Modify `apps/web/src/app/settings/page.tsx`; Test `apps/web/test/use-base-currency.test.tsx`.

- [ ] **Step 1: Write the failing test** `apps/web/test/use-base-currency.test.tsx`

```tsx
import { describe, test, expect, afterEach, beforeEach } from "bun:test";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { useBaseCurrency } from "../src/data/use-base-currency";

afterEach(cleanup);
beforeEach(() => localStorage.clear());

function Harness() {
  const [base, setBase] = useBaseCurrency();
  return (
    <div>
      <span data-testid="base">{base}</span>
      <button onClick={() => setBase("EUR")}>eur</button>
    </div>
  );
}

describe("useBaseCurrency", () => {
  test("defaults to USD", () => {
    render(<Harness />);
    expect(screen.getByTestId("base").textContent).toBe("USD");
  });
  test("setting persists to localStorage and updates state", () => {
    render(<Harness />);
    fireEvent.click(screen.getByText("eur"));
    expect(screen.getByTestId("base").textContent).toBe("EUR");
    expect(localStorage.getItem("recurr.baseCurrency")).toBe("EUR");
  });
  test("reads an existing stored value", () => {
    localStorage.setItem("recurr.baseCurrency", "GBP");
    render(<Harness />);
    expect(screen.getByTestId("base").textContent).toBe("GBP");
  });
});
```

- [ ] **Step 2: Run, confirm FAIL** — `bun test apps/web/test/use-base-currency.test.tsx`.

- [ ] **Step 3: Implement** `apps/web/src/data/use-base-currency.ts`

```ts
"use client";
import { useState, useCallback } from "react";

const KEY = "recurr.baseCurrency";

function read(): string {
  if (typeof window === "undefined") return "USD";
  return localStorage.getItem(KEY) ?? "USD";
}

/** The user's display/base currency, persisted in localStorage. */
export function useBaseCurrency(): [string, (code: string) => void] {
  const [base, setBase] = useState<string>(read);
  const set = useCallback((code: string) => {
    localStorage.setItem(KEY, code);
    setBase(code);
  }, []);
  return [base, set];
}
```

- [ ] **Step 4: Add the picker to Settings** — in `apps/web/src/app/settings/page.tsx`, import `useBaseCurrency` and `CURRENCIES`, and add a section (place it above Appearance). Add near the top of the component body: `const [base, setBase] = useBaseCurrency();` and render:

```tsx
      <section className="mb-8">
        <h2 className="mb-2 text-sm font-medium text-[var(--color-muted)]">
          Base currency
        </h2>
        <select
          aria-label="Base currency"
          value={base}
          onChange={(e) => setBase(e.target.value)}
          className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
        >
          {CURRENCIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} — {c.name}
            </option>
          ))}
        </select>
      </section>
```
Imports to add at the top of the file: `import { useBaseCurrency } from "@/data/use-base-currency";` and `import { CURRENCIES } from "@/lib/currencies";`.

- [ ] **Step 5: Run + build + commit**

Run: `bun test apps/web/test/use-base-currency.test.tsx` (3 pass), then `cd apps/web && bun run build` (green).
```bash
git add apps/web/src/data/use-base-currency.ts apps/web/src/app/settings/page.tsx apps/web/test/use-base-currency.test.tsx
git commit -m "feat(web): base currency setting persisted to localStorage"
```

---

### Task 2: Dashboard compute logic (pure)

**Files:** Create `apps/web/src/lib/dashboard.ts`; Test `apps/web/test/dashboard.test.ts`.

- [ ] **Step 1: Write the failing test** `apps/web/test/dashboard.test.ts`

```ts
import { describe, test, expect } from "bun:test";
import { computeDashboard } from "../src/lib/dashboard";
import { DEFAULT_RATES } from "@subtracker/fx";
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
    anchorDate: "2024-01-15",
    status: "active",
    category: "Other",
    reminderConfig: { enabled: false, daysBefore: 3 },
    costHistory: [],
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
    ...over,
  };
}

const T = DEFAULT_RATES; // base USD

describe("computeDashboard", () => {
  test("sums annualized cost of active subs in the base currency", () => {
    const d = computeDashboard(
      [sub({ cost: 10, intervalUnit: "month" }), sub({ cost: 120, intervalUnit: "year" })],
      "USD",
      T,
    );
    // 10/mo -> 120/yr ; 120/yr -> 120/yr ; total 240/yr, 20/mo
    expect(d.annual).toBeCloseTo(240, 6);
    expect(d.monthly).toBeCloseTo(20, 6);
    expect(d.activeCount).toBe(2);
    expect(d.missing).toEqual([]);
    expect(d.base).toBe("USD");
  });

  test("excludes non-active subscriptions", () => {
    const d = computeDashboard(
      [
        sub({ cost: 10, status: "active" }),
        sub({ cost: 999, status: "paused" }),
        sub({ cost: 999, status: "cancelled" }),
        sub({ cost: 999, status: "trial" }),
      ],
      "USD",
      T,
    );
    expect(d.activeCount).toBe(1);
    expect(d.annual).toBeCloseTo(120, 6);
  });

  test("converts foreign currencies into the base", () => {
    // 92 EUR/yr at 0.92 -> 100 USD/yr
    const d = computeDashboard(
      [sub({ cost: 92, currency: "EUR", intervalUnit: "year" })],
      "USD",
      T,
    );
    expect(d.annual).toBeCloseTo(100, 6);
    expect(d.missing).toEqual([]);
  });

  test("reports currencies it cannot convert and excludes them", () => {
    const d = computeDashboard(
      [
        sub({ cost: 10, currency: "USD", intervalUnit: "year" }),
        sub({ cost: 10, currency: "XYZ", intervalUnit: "year" }),
      ],
      "USD",
      T,
    );
    expect(d.annual).toBeCloseTo(10, 6);
    expect(d.missing).toEqual(["XYZ"]);
  });

  test("breaks spend down by category, sorted descending", () => {
    const d = computeDashboard(
      [
        sub({ cost: 10, intervalUnit: "year", category: "Music" }),
        sub({ cost: 50, intervalUnit: "year", category: "Software" }),
        sub({ cost: 5, intervalUnit: "year", category: "Software" }),
      ],
      "USD",
      T,
    );
    expect(d.byCategory).toEqual([
      { category: "Software", annual: 55 },
      { category: "Music", annual: 10 },
    ]);
  });

  test("empty input yields zeros", () => {
    const d = computeDashboard([], "USD", T);
    expect(d).toEqual({
      base: "USD",
      monthly: 0,
      annual: 0,
      missing: [],
      byCategory: [],
      activeCount: 0,
    });
  });
});
```

- [ ] **Step 2: Run, confirm FAIL** — `bun test apps/web/test/dashboard.test.ts`.

- [ ] **Step 3: Implement** `apps/web/src/lib/dashboard.ts`

```ts
// apps/web/src/lib/dashboard.ts
import { annualMultiplier } from "@subtracker/core";
import { sumInCurrency, type Money, type RateTable } from "@subtracker/fx";
import type { Subscription } from "@subtracker/store";

export interface CategoryTotal {
  category: string;
  annual: number;
}

export interface DashboardSummary {
  base: string;
  monthly: number;
  annual: number;
  missing: string[];
  byCategory: CategoryTotal[];
  activeCount: number;
}

/** Annualized cost of a single subscription, in its own currency. */
function annualizedMoney(sub: Subscription): Money {
  return { amount: sub.cost * annualMultiplier(sub), currency: sub.currency };
}

/**
 * Aggregate active subscriptions into annual + monthly totals in `base`,
 * with a spend-by-category breakdown. Only "active" subs count toward spend
 * (trial = not yet paying; paused/cancelled = not paying). Currencies the
 * rate table cannot convert are excluded and reported in `missing`.
 */
export function computeDashboard(
  subs: Subscription[],
  base: string,
  table: RateTable,
): DashboardSummary {
  const active = subs.filter((s) => s.status === "active");

  const { total: annual, missing } = sumInCurrency(
    active.map(annualizedMoney),
    base,
    table,
  );

  const groups = new Map<string, Money[]>();
  for (const s of active) {
    const list = groups.get(s.category) ?? [];
    list.push(annualizedMoney(s));
    groups.set(s.category, list);
  }
  const byCategory: CategoryTotal[] = [...groups.entries()]
    .map(([category, items]) => ({
      category,
      annual: sumInCurrency(items, base, table).total,
    }))
    .sort((a, b) => b.annual - a.annual);

  return {
    base,
    monthly: annual / 12,
    annual,
    missing,
    byCategory,
    activeCount: active.length,
  };
}
```

- [ ] **Step 4: Run, confirm PASS** — all 6 tests. If a float assertion is off, do NOT weaken — report.

- [ ] **Step 5: Commit**
```bash
git add apps/web/src/lib/dashboard.ts apps/web/test/dashboard.test.ts
git commit -m "feat(web): dashboard totals + by-category aggregation (pure)"
```

---

### Task 3: Dashboard page (home)

**Files:** Replace `apps/web/src/app/page.tsx`; Test `apps/web/test/dashboard-page.test.tsx`.

- [ ] **Step 1: Write the failing test** `apps/web/test/dashboard-page.test.tsx`

```tsx
import { describe, test, expect, afterEach, beforeEach } from "bun:test";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import Home from "../src/app/page";
import { getDb, getRepo } from "../src/data/db";

afterEach(cleanup);
beforeEach(async () => {
  await getDb().subscriptions.clear();
  localStorage.clear();
});

describe("Dashboard page", () => {
  test("shows zero totals with no subscriptions", async () => {
    render(<Home />);
    await waitFor(() => {
      expect(screen.getByText(/monthly/i)).toBeDefined();
    });
    // $0.00 appears for both monthly and annual
    expect(screen.getAllByText("$0.00").length).toBeGreaterThan(0);
  });

  test("shows annualized total and active count", async () => {
    await getRepo().create({
      name: "Yearly Thing",
      cost: 120,
      currency: "USD",
      intervalUnit: "year",
      intervalCount: 1,
      anchorDate: "2024-01-15",
      category: "Software",
      status: "active",
    });
    render(<Home />);
    await waitFor(() => {
      expect(screen.getByText("$120.00")).toBeDefined(); // annual
    });
    expect(screen.getByText("$10.00")).toBeDefined(); // monthly
  });

  test("warns when a currency cannot be converted", async () => {
    await getRepo().create({
      name: "Odd",
      cost: 10,
      currency: "XYZ",
      intervalUnit: "year",
      intervalCount: 1,
      anchorDate: "2024-01-15",
      category: "Other",
      status: "active",
    });
    render(<Home />);
    await waitFor(() => {
      expect(screen.getByText(/couldn't convert/i)).toBeDefined();
    });
    expect(screen.getByText(/XYZ/)).toBeDefined();
  });
});
```

- [ ] **Step 2: Run, confirm FAIL** — `bun test apps/web/test/dashboard-page.test.tsx`.

- [ ] **Step 3: Implement** `apps/web/src/app/page.tsx`

```tsx
"use client";
import { DEFAULT_RATES } from "@subtracker/fx";
import { useSubscriptions } from "@/data/hooks";
import { useBaseCurrency } from "@/data/use-base-currency";
import { computeDashboard } from "@/lib/dashboard";
import { formatMoney } from "@/lib/format";
import { CsvExportButton } from "@/components/csv-export-button";

export default function Home() {
  const subs = useSubscriptions();
  const [base] = useBaseCurrency();

  if (subs === undefined) {
    return <p className="text-[var(--color-muted)]">Loading…</p>;
  }

  const d = computeDashboard(subs, base, DEFAULT_RATES);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <CsvExportButton subscriptions={subs} />
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--color-border)] p-4">
          <div className="text-xs uppercase tracking-wide text-[var(--color-muted)]">
            Monthly
          </div>
          <div className="mt-1 text-3xl font-bold text-[var(--color-accent)]">
            {formatMoney(d.monthly, base)}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] p-4">
          <div className="text-xs uppercase tracking-wide text-[var(--color-muted)]">
            Annual
          </div>
          <div className="mt-1 text-3xl font-bold">
            {formatMoney(d.annual, base)}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] p-4">
          <div className="text-xs uppercase tracking-wide text-[var(--color-muted)]">
            Active
          </div>
          <div className="mt-1 text-3xl font-bold">{d.activeCount}</div>
        </div>
      </div>

      {d.missing.length > 0 && (
        <p
          role="status"
          className="mb-6 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-600"
        >
          Couldn&apos;t convert {d.missing.join(", ")} — not included in totals.
          Rates as of {DEFAULT_RATES.asOf}.
        </p>
      )}

      <section>
        <h2 className="mb-3 text-sm font-medium text-[var(--color-muted)]">
          Spend by category (annual)
        </h2>
        {d.byCategory.length === 0 ? (
          <p className="text-sm text-[var(--color-muted)]">No active spend.</p>
        ) : (
          <ul className="space-y-1">
            {d.byCategory.map((c) => (
              <li
                key={c.category}
                className="flex justify-between border-b border-[var(--color-border)] py-2 text-sm"
              >
                <span>{c.category}</span>
                <span className="font-medium">{formatMoney(c.annual, base)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
```

NOTE: this imports `CsvExportButton` (built in Task 5). To keep tasks independently testable, do Task 5 BEFORE this task's final build, OR create a temporary no-op stub now and replace it in Task 5. RECOMMENDED: reorder locally — implement `csv-export-button.tsx` (Task 5 Step 3) first if executing strictly top-to-bottom would break the build. The controller may run Task 5 before Task 3's build step; either way the import path is `@/components/csv-export-button` exporting `CsvExportButton`.

- [ ] **Step 4: Run, confirm PASS** — `bun test apps/web/test/dashboard-page.test.tsx`. (Requires `CsvExportButton` to exist — see note. If running this before Task 5, create the component first.) All 3 tests pass.

- [ ] **Step 5: Build + commit**
```bash
cd apps/web && bun run build   # green
git add apps/web/src/app/page.tsx apps/web/test/dashboard-page.test.tsx
git commit -m "feat(web): dashboard home with totals, by-category, missing-currency notice"
```

---

### Task 4: CSV export (pure + button)

**Note:** implement this BEFORE Task 3's build if executing strictly in order (Task 3 imports `CsvExportButton`). Listed after Task 2 logically; the controller should sequence csv before the dashboard page build.

**Files:** Create `apps/web/src/lib/csv.ts`, `apps/web/src/components/csv-export-button.tsx`; Test `apps/web/test/csv.test.ts`.

- [ ] **Step 1: Write the failing test** `apps/web/test/csv.test.ts`

```ts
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
```

- [ ] **Step 2: Run, confirm FAIL** — `bun test apps/web/test/csv.test.ts`.

- [ ] **Step 3: Implement**

`apps/web/src/lib/csv.ts`:
```ts
// apps/web/src/lib/csv.ts
import type { Subscription } from "@subtracker/store";

const COLUMNS = [
  "name",
  "category",
  "cost",
  "currency",
  "intervalUnit",
  "intervalCount",
  "anchorDate",
  "status",
  "trialEndDate",
  "paymentLabel",
  "notes",
  "createdAt",
] as const satisfies readonly (keyof Subscription)[];

function escape(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/** Serialize subscriptions to CSV (header + one row each). RFC-4180 escaping. */
export function toCsv(subs: Subscription[]): string {
  const header = COLUMNS.join(",");
  const rows = subs.map((s) =>
    COLUMNS.map((col) => escape(String(s[col] ?? ""))).join(","),
  );
  return [header, ...rows].join("\n");
}
```

`apps/web/src/components/csv-export-button.tsx`:
```tsx
"use client";
import type { Subscription } from "@subtracker/store";
import { toCsv } from "@/lib/csv";

export function CsvExportButton({
  subscriptions,
}: {
  subscriptions: Subscription[];
}) {
  function handleExport() {
    const blob = new Blob([toCsv(subscriptions)], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "recurr-subscriptions.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={handleExport}
      disabled={subscriptions.length === 0}
      className="rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm font-medium text-[var(--color-text)] disabled:opacity-50"
    >
      Export CSV
    </button>
  );
}
```

- [ ] **Step 4: Run, confirm PASS** — `bun test apps/web/test/csv.test.ts` (3 pass).

- [ ] **Step 5: Commit**
```bash
git add apps/web/src/lib/csv.ts apps/web/src/components/csv-export-button.tsx apps/web/test/csv.test.ts
git commit -m "feat(web): CSV export of subscriptions"
```

---

### Task 5: Calendar + upcoming charges

**Files:** Create `apps/web/src/lib/calendar.ts`, `apps/web/src/components/month-calendar.tsx`, `apps/web/src/app/calendar/page.tsx`; Test `apps/web/test/calendar.test.ts`, `apps/web/test/calendar-page.test.tsx`.

- [ ] **Step 1: Write the failing tests**

`apps/web/test/calendar.test.ts`:
```ts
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
    // anchor 2024-01-31 monthly -> Feb 2024 clamps to the 29th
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
    // Feb 2024: 1, 8, 15, 22, 29 -> 5 charges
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
    // from 2024-01-15: A next = 2024-02-10, B next = 2024-01-20 -> B first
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
```

`apps/web/test/calendar-page.test.tsx`:
```tsx
import { describe, test, expect, afterEach, beforeEach } from "bun:test";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import CalendarPage from "../src/app/calendar/page";
import { getDb, getRepo } from "../src/data/db";

afterEach(cleanup);
beforeEach(async () => {
  await getDb().subscriptions.clear();
});

describe("Calendar page", () => {
  test("renders and lists an upcoming charge for an active sub", async () => {
    await getRepo().create({
      name: "Netflix",
      cost: 15.49,
      currency: "USD",
      intervalUnit: "month",
      intervalCount: 1,
      anchorDate: "2024-01-31",
      category: "Streaming",
      status: "active",
    });
    render(<CalendarPage />);
    await waitFor(() => {
      expect(screen.getByText(/upcoming/i)).toBeDefined();
    });
    expect(screen.getByText("Netflix")).toBeDefined();
  });
});
```

- [ ] **Step 2: Run, confirm FAIL** — `bun test apps/web/test/calendar.test.ts apps/web/test/calendar-page.test.tsx`.

- [ ] **Step 3: Implement**

`apps/web/src/lib/calendar.ts`:
```ts
// apps/web/src/lib/calendar.ts
import { nextChargeFor, upcomingChargesFor } from "@subtracker/store";
import type { Subscription } from "@subtracker/store";

export interface DayCharge {
  day: number;
  name: string;
  cost: number;
  currency: string;
}

export interface UpcomingItem {
  date: string;
  name: string;
  cost: number;
  currency: string;
}

function isActive(s: Subscription): boolean {
  return s.status === "active";
}

/** Charges landing in the given month (0-based month index), across active subs. */
export function chargesForMonth(
  subs: Subscription[],
  year: number,
  month0: number,
): DayCharge[] {
  const prefix = `${year}-${String(month0 + 1).padStart(2, "0")}`;
  const start = `${prefix}-01`;
  const out: DayCharge[] = [];
  for (const s of subs.filter(isActive)) {
    // 32 covers a full month even for daily cycles; list is ascending, so we
    // can stop at the first date past the target month.
    for (const date of upcomingChargesFor(s, start, 32)) {
      if (date.slice(0, 7) !== prefix) break;
      out.push({
        day: Number(date.slice(8, 10)),
        name: s.name,
        cost: s.cost,
        currency: s.currency,
      });
    }
  }
  return out.sort((a, b) => a.day - b.day);
}

/** Each active sub's next charge on/after `from`, soonest first, capped at `count`. */
export function upcomingList(
  subs: Subscription[],
  from: string,
  count: number,
): UpcomingItem[] {
  return subs
    .filter(isActive)
    .map((s) => ({
      date: nextChargeFor(s, from),
      name: s.name,
      cost: s.cost,
      currency: s.currency,
    }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, count);
}
```

`apps/web/src/components/month-calendar.tsx`:
```tsx
"use client";
import type { DayCharge } from "@/lib/calendar";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function MonthCalendar({
  year,
  month0,
  charges,
}: {
  year: number;
  month0: number;
  charges: DayCharge[];
}) {
  const daysInMonth = new Date(year, month0 + 1, 0).getDate();
  const firstWeekday = new Date(year, month0, 1).getDay();
  const chargedDays = new Set(charges.map((c) => c.day));

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);

  return (
    <div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-[var(--color-muted)]">
        {WEEKDAYS.map((w) => (
          <div key={w} className="py-1">
            {w}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => (
          <div
            key={i}
            className="aspect-square rounded-lg border border-[var(--color-border)] p-1 text-sm"
          >
            {d !== null && (
              <div className="flex h-full flex-col">
                <span>{d}</span>
                {chargedDays.has(d) && (
                  <span className="mt-auto h-2 w-2 rounded-full bg-[var(--color-accent)]" />
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
```

`apps/web/src/app/calendar/page.tsx`:
```tsx
"use client";
import { useSubscriptions } from "@/data/hooks";
import { chargesForMonth, upcomingList } from "@/lib/calendar";
import { MonthCalendar } from "@/components/month-calendar";
import { formatMoney } from "@/lib/format";

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function CalendarPage() {
  const subs = useSubscriptions();
  if (subs === undefined) {
    return <p className="text-[var(--color-muted)]">Loading…</p>;
  }

  const now = new Date();
  const year = now.getFullYear();
  const month0 = now.getMonth();
  const charges = chargesForMonth(subs, year, month0);
  const upcoming = upcomingList(subs, todayISO(), 10);

  const monthName = now.toLocaleString("en-US", { month: "long" });

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">
        Calendar — {monthName} {year}
      </h1>

      <div className="mb-8">
        <MonthCalendar year={year} month0={month0} charges={charges} />
      </div>

      <section>
        <h2 className="mb-3 text-sm font-medium text-[var(--color-muted)]">
          Upcoming charges
        </h2>
        {upcoming.length === 0 ? (
          <p className="text-sm text-[var(--color-muted)]">
            No upcoming charges.
          </p>
        ) : (
          <ul className="space-y-1">
            {upcoming.map((u, i) => (
              <li
                key={i}
                className="flex justify-between border-b border-[var(--color-border)] py-2 text-sm"
              >
                <span>
                  {u.date} · {u.name}
                </span>
                <span className="font-medium">
                  {formatMoney(u.cost, u.currency)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
```

- [ ] **Step 4: Run, confirm PASS** — `bun test apps/web/test/calendar.test.ts apps/web/test/calendar-page.test.tsx`. All pass. If `chargesForMonth` weekly count differs (e.g. boundary), recheck against the clamp rule — do not weaken; report.

- [ ] **Step 5: Build + commit**
```bash
cd apps/web && bun run build   # green
git add apps/web/src/lib/calendar.ts apps/web/src/components/month-calendar.tsx apps/web/src/app/calendar/page.tsx apps/web/test/calendar.test.ts apps/web/test/calendar-page.test.tsx
git commit -m "feat(web): calendar view with month grid and upcoming charges"
```

---

### Task 6: PWA manifest + meta + icon + final verification

**Files:** Create `apps/web/public/manifest.webmanifest`, `apps/web/public/icon.svg`; Modify `apps/web/src/app/layout.tsx` (manifest link + viewport/theme-color).

- [ ] **Step 1: `apps/web/public/manifest.webmanifest`**

```json
{
  "name": "Recurr",
  "short_name": "Recurr",
  "description": "Track your subscriptions, locally and privately.",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#0f172a",
  "theme_color": "#0f172a",
  "icons": [
    {
      "src": "/icon.svg",
      "sizes": "any",
      "type": "image/svg+xml",
      "purpose": "any maskable"
    }
  ]
}
```

- [ ] **Step 2: `apps/web/public/icon.svg`** — a simple recurring-arrow mark on the brand dark, violet accent.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" rx="96" fill="#0f172a"/>
  <path d="M256 144a112 112 0 1 0 109 88" fill="none" stroke="#a78bfa" stroke-width="40" stroke-linecap="round"/>
  <path d="M256 96l56 48-56 48z" fill="#a78bfa"/>
</svg>
```

- [ ] **Step 3: Wire metadata in `apps/web/src/app/layout.tsx`** — add `manifest` to the `metadata` export and a `viewport` export with theme color. Keep the existing theme bootstrap + ThemeProvider + AppShell. Add:

```tsx
import type { Metadata, Viewport } from "next";
// ...
export const metadata: Metadata = {
  title: "Recurr",
  description: "Track your subscriptions, locally and privately.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#0f172a",
  width: "device-width",
  initialScale: 1,
};
```
(Merge into the existing layout — do not remove the `<head>` bootstrap script, `suppressHydrationWarning`, ThemeProvider, or AppShell.)

- [ ] **Step 4: Build + verify manifest served**
```
cd apps/web && bun run build   # green
cd apps/web && (bun run dev > /tmp/recurr-4c.log 2>&1 &) ; sleep 9 ; for p in / /subscriptions /calendar /settings /manifest.webmanifest /icon.svg ; do curl -s -o /dev/null -w "$p:%{http_code}\n" http://localhost:3000$p ; done ; pkill -f "next dev" || true ; tail -n 12 /tmp/recurr-4c.log
```
Expected: all routes + `/manifest.webmanifest` + `/icon.svg` return 200.

- [ ] **Step 5: Full suite + type check (all packages + app)**
```bash
bun test
bun x tsc -p packages/core/tsconfig.json
cd apps/web && bun x tsc --noEmit -p tsconfig.json   # or: bun run build covers the app typecheck
```
Expected: all tests pass; no tsc error lines. Report the final test total.

- [ ] **Step 6: Commit**
```bash
git add apps/web/public/manifest.webmanifest apps/web/public/icon.svg apps/web/src/app/layout.tsx
git commit -m "feat(web): PWA manifest, app icon, and theme-color meta"
```

---

## Self-Review

**Spec coverage (4c slice + Stage-1 completion):**
- Dashboard monthly + annualized totals (core annualization → fx aggregation into base) → `computeDashboard` (T2) + page (T3). ✓
- Spend-by-category → `byCategory` (T2, T3). ✓
- Multi-currency totals + visible "couldn't convert" notice with `asOf` → `missing` surfaced (T2, T3). ✓
- Active-subscription count → `activeCount` (T2, T3). ✓
- Calendar of renewals (month grid) + upcoming list → `chargesForMonth`/`upcomingList` + MonthCalendar + page (T5). ✓
- CSV export → `toCsv` + button (T4). ✓
- Base (display) currency setting → `useBaseCurrency` + Settings picker (T1). ✓
- PWA manifest/icon/theme-color → (T6). ✓ (SVG icon used; store-grade PNG 192/512 icons remain a content follow-up — noted, real image assets can't be generated here.)
- *Out of scope (Stage 2):* sync, accounts, AI entry, reminders delivery, price-hike UI.

**Ordering caveat:** Task 3 (dashboard page) imports `CsvExportButton` from Task 4 — execute Task 4 before Task 3's build, or stub then replace. Flagged in both tasks.

**Placeholder scan:** No TBD/TODO. Pure logic (`computeDashboard`, `chargesForMonth`, `upcomingList`, `toCsv`) is fully implemented with real-behavior tests; pages have complete code.

**Type/consistency:** `DashboardSummary`/`CategoryTotal` (dashboard.ts) consumed by the page; `DayCharge`/`UpcomingItem` (calendar.ts) by MonthCalendar/page; `toCsv` by CsvExportButton. `annualMultiplier(sub)` relies on `Subscription` being structurally assignable to `BillingCycle` (it has anchorDate/intervalUnit/intervalCount). Base currency: `useBaseCurrency` key `recurr.baseCurrency` matches between hook and tests; default "USD". Money formatting via `formatMoney` (4b). `DEFAULT_RATES` from fx provides the table + `asOf`. Only "active" subs count toward dashboard totals and calendar charges — consistent across `computeDashboard`, `chargesForMonth`, and `upcomingList`.
