# Stage 1 · Plan 4b — Subscription Management UI

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The first functional Recurr screens — list, add, edit, delete, and manage subscriptions — composing the already-built `@subtracker/store` repository, `@subtracker/catalog` search, and the reactive data hooks into a themed UI inside the 4a app shell.

**Architecture:** Pure client-side React on top of the 4a foundation. Forms write through `getRepo()` (validation + cost-history already enforced in the repository); the list reads reactively via `useSubscriptions()` (`useLiveQuery`), so writes reflect instantly. Money is formatted with `Intl.NumberFormat`; next-charge dates come from `nextChargeFor` (the core clamp rule). No new runtime dependencies, no new toolchain.

**Tech Stack:** Next 16 App Router, React 19, Tailwind v4 — all established in 4a. Tests: `bun:test` + happy-dom + Testing Library (harness from 4a). Run all tests from the repo root (`bun test`) unless noted; the app build is `cd apps/web && bun run build`.

**Spec:** `docs/superpowers/specs/2026-06-15-recurr-stage1-ui-design.md` (§6 Subscriptions). **Builds on:** Plan 4a (shell, theming, `getDb`/`getRepo`, `useSubscriptions`/`useSubscription`).

---

## What 4b uses (already built)
- `@subtracker/store`: `SubscriptionRepository` (`create`/`get`/`list`/`update`/`setStatus`/`remove` — all validated, status-checked, cost-history-tracked); types `Subscription`, `NewSubscription`, `SubscriptionPatch`, `SubscriptionStatus`, `ReminderConfig`, `IntervalUnit`; `nextChargeFor(sub, fromISODate)`.
- `@subtracker/catalog`: `searchServices`, `getServiceById`, `listCategories`, type `CatalogService` (with `cancelUrl`).
- `apps/web/src/data/db.ts`: `getDb()`, `getRepo()` (browser-only singletons over the `"recurr"` DB).
- `apps/web/src/data/hooks.ts`: `useSubscriptions()`, `useSubscription(id)`.
- Theme tokens: `var(--color-text|surface|border|muted|accent|bg)`.

## Testing note (singleton DB isolation)
`getDb()` returns one shared `"recurr"` IndexedDB. Component tests that touch data MUST reset it in `beforeEach`:
```ts
import { getDb } from "../src/data/db";
beforeEach(async () => { await getDb().subscriptions.clear(); });
```
Tests run under the root preload (happy-dom + fake-indexeddb) via `bun test`, or `cd apps/web && bun test` (self-sufficient preload from 4a).

## File Structure (added by this plan)
```
apps/web/src/
  lib/
    format.ts            # formatMoney(amount, currency, locale?)
    currencies.ts        # CURRENCIES (curated ISO list for the picker)
    status.ts            # STATUSES, statusLabel()
  components/
    service-combobox.tsx # catalog autocomplete name input
    subscription-form.tsx# shared add/edit form
    status-badge.tsx     # status pill
    subscription-row.tsx # one list row + actions
    empty-state.tsx      # first-run empty state
  app/subscriptions/
    page.tsx             # list page
    new/page.tsx         # add route
    [id]/edit/page.tsx   # edit route
apps/web/test/           # matching *.test.ts(x)
```

---

### Task 1: Pure helpers — money formatting, currencies, status labels

**Files:** Create `apps/web/src/lib/format.ts`, `apps/web/src/lib/currencies.ts`, `apps/web/src/lib/status.ts`; Test `apps/web/test/format.test.ts`, `apps/web/test/currencies.test.ts`, `apps/web/test/status.test.ts`.

- [ ] **Step 1: Write the failing tests**

`apps/web/test/format.test.ts`:
```ts
import { describe, test, expect } from "bun:test";
import { formatMoney } from "../src/lib/format";

describe("formatMoney", () => {
  test("formats USD with the dollar symbol and two decimals", () => {
    expect(formatMoney(15.49, "USD")).toBe("$15.49");
  });
  test("formats EUR with the euro symbol", () => {
    expect(formatMoney(11.99, "EUR")).toBe("€11.99");
  });
  test("formats JPY with no decimal places", () => {
    expect(formatMoney(155, "JPY")).toBe("¥155");
  });
  test("falls back to the currency code for unknown currencies", () => {
    // Non-ISO codes render with the code itself; just assert it contains it.
    expect(formatMoney(10, "XTS")).toContain("XTS");
  });
  test("rounds to the currency's standard fraction digits", () => {
    expect(formatMoney(9.005, "USD")).toBe("$9.01");
  });
});
```

`apps/web/test/currencies.test.ts`:
```ts
import { describe, test, expect } from "bun:test";
import { CURRENCIES } from "../src/lib/currencies";

describe("CURRENCIES", () => {
  test("is non-empty and includes the fx-known currencies", () => {
    const codes = CURRENCIES.map((c) => c.code);
    for (const c of ["USD", "EUR", "GBP", "JPY", "INR", "CAD", "AUD"]) {
      expect(codes).toContain(c);
    }
  });
  test("every code is a 3-letter uppercase ISO code and unique", () => {
    const codes = CURRENCIES.map((c) => c.code);
    for (const c of codes) expect(c).toMatch(/^[A-Z]{3}$/);
    expect(new Set(codes).size).toBe(codes.length);
  });
  test("every entry has a non-empty name", () => {
    for (const c of CURRENCIES) expect(c.name.trim()).not.toBe("");
  });
});
```

`apps/web/test/status.test.ts`:
```ts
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
```

- [ ] **Step 2: Run, confirm FAIL** — `bun test apps/web/test/format.test.ts apps/web/test/currencies.test.ts apps/web/test/status.test.ts` → modules not found.

- [ ] **Step 3: Implement**

`apps/web/src/lib/format.ts`:
```ts
// apps/web/src/lib/format.ts

/**
 * Format a monetary amount using the currency's locale conventions.
 * Locale defaults to en-US for deterministic, stable output; unknown/non-ISO
 * currency codes render with the code itself (Intl fallback).
 */
export function formatMoney(
  amount: number,
  currency: string,
  locale = "en-US",
): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
    }).format(amount);
  } catch {
    // Invalid currency code: fall back to a plain number + the raw code.
    return `${amount.toFixed(2)} ${currency}`;
  }
}
```

`apps/web/src/lib/currencies.ts`:
```ts
// apps/web/src/lib/currencies.ts

export interface CurrencyOption {
  code: string;
  name: string;
}

/** Curated common currencies for the picker. The first seven are the ones the
 *  bundled FX snapshot can convert; others still work but may show in the
 *  dashboard's "couldn't convert" notice. */
export const CURRENCIES: CurrencyOption[] = [
  { code: "USD", name: "US Dollar" },
  { code: "EUR", name: "Euro" },
  { code: "GBP", name: "British Pound" },
  { code: "JPY", name: "Japanese Yen" },
  { code: "INR", name: "Indian Rupee" },
  { code: "CAD", name: "Canadian Dollar" },
  { code: "AUD", name: "Australian Dollar" },
  { code: "CHF", name: "Swiss Franc" },
  { code: "CNY", name: "Chinese Yuan" },
  { code: "SEK", name: "Swedish Krona" },
  { code: "NOK", name: "Norwegian Krone" },
  { code: "NZD", name: "New Zealand Dollar" },
  { code: "SGD", name: "Singapore Dollar" },
  { code: "HKD", name: "Hong Kong Dollar" },
  { code: "MXN", name: "Mexican Peso" },
  { code: "BRL", name: "Brazilian Real" },
  { code: "ZAR", name: "South African Rand" },
  { code: "AED", name: "UAE Dirham" },
  { code: "KRW", name: "South Korean Won" },
  { code: "PLN", name: "Polish Zloty" },
];
```

`apps/web/src/lib/status.ts`:
```ts
// apps/web/src/lib/status.ts
import type { SubscriptionStatus } from "@subtracker/store";

export const STATUSES: SubscriptionStatus[] = [
  "active",
  "trial",
  "paused",
  "cancelled",
];

const LABELS: Record<SubscriptionStatus, string> = {
  active: "Active",
  trial: "Trial",
  paused: "Paused",
  cancelled: "Cancelled",
};

export function statusLabel(status: SubscriptionStatus): string {
  return LABELS[status];
}
```

- [ ] **Step 4: Run, confirm PASS** — same command → all pass. (If `Intl` output differs from `$15.49`/`€11.99`/`¥155` under Bun's ICU, do NOT weaken — report DONE_WITH_CONCERNS with the actual strings so the controller can decide.)

- [ ] **Step 5: Type check + commit**

Run: `cd apps/web && bun run build` (sanity) — green.
```bash
git add apps/web/src/lib/format.ts apps/web/src/lib/currencies.ts apps/web/src/lib/status.ts apps/web/test/format.test.ts apps/web/test/currencies.test.ts apps/web/test/status.test.ts
git commit -m "feat(web): money formatting, currency list, and status labels"
```

---

### Task 2: ServiceCombobox (catalog autocomplete)

A name input that suggests catalog services as you type; selecting one fills name/category/serviceId upstream.

**Files:** Create `apps/web/src/components/service-combobox.tsx`; Test `apps/web/test/service-combobox.test.tsx`.

- [ ] **Step 1: Write the failing test** `apps/web/test/service-combobox.test.tsx`

```tsx
import { describe, test, expect, afterEach } from "bun:test";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { useState } from "react";
import { ServiceCombobox } from "../src/components/service-combobox";
import type { CatalogService } from "@subtracker/catalog";

afterEach(cleanup);

function Harness() {
  const [name, setName] = useState("");
  const [picked, setPicked] = useState<CatalogService | null>(null);
  return (
    <div>
      <ServiceCombobox
        value={name}
        onChange={setName}
        onSelectService={(svc) => {
          setPicked(svc);
          setName(svc.name);
        }}
      />
      <span data-testid="name">{name}</span>
      <span data-testid="picked">{picked?.id ?? ""}</span>
    </div>
  );
}

describe("ServiceCombobox", () => {
  test("typing shows catalog suggestions and selecting fills the name + service", () => {
    render(<Harness />);
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "net" } });
    const option = screen.getByText("Netflix");
    fireEvent.click(option);
    expect(screen.getByTestId("name").textContent).toBe("Netflix");
    expect(screen.getByTestId("picked").textContent).toBe("netflix");
  });

  test("free typing without selecting updates the value and shows no stale picked id", () => {
    render(<Harness />);
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "My Custom Sub" } });
    expect(screen.getByTestId("name").textContent).toBe("My Custom Sub");
    expect(screen.getByTestId("picked").textContent).toBe("");
  });
});
```

- [ ] **Step 2: Run, confirm FAIL** — `bun test apps/web/test/service-combobox.test.tsx`.

- [ ] **Step 3: Implement** `apps/web/src/components/service-combobox.tsx`

```tsx
"use client";
import { useState } from "react";
import { searchServices } from "@subtracker/catalog";
import type { CatalogService } from "@subtracker/catalog";

interface ServiceComboboxProps {
  value: string;
  onChange: (name: string) => void;
  onSelectService: (svc: CatalogService) => void;
}

export function ServiceCombobox({
  value,
  onChange,
  onSelectService,
}: ServiceComboboxProps) {
  const [open, setOpen] = useState(false);
  const results = value.trim() ? searchServices(value, 6) : [];

  return (
    <div className="relative">
      <input
        role="combobox"
        aria-expanded={open && results.length > 0}
        aria-autocomplete="list"
        className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
        placeholder="e.g. Netflix"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          // delay so an option's onMouseDown/click registers before close
          setTimeout(() => setOpen(false), 120);
        }}
      />
      {open && results.length > 0 && (
        <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]">
          {results.map((svc) => (
            <li key={svc.id}>
              <button
                type="button"
                className="block w-full px-3 py-2 text-left text-sm text-[var(--color-text)] hover:bg-[var(--color-bg)]"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onSelectService(svc);
                  setOpen(false);
                }}
              >
                {svc.name}
                <span className="ml-2 text-xs text-[var(--color-muted)]">
                  {svc.category}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Run, confirm PASS** — `bun test apps/web/test/service-combobox.test.tsx`. If the dropdown timing makes the click flaky under happy-dom, the `onMouseDown preventDefault` + click should make it deterministic; if not, report.

- [ ] **Step 5: Commit**
```bash
git add apps/web/src/components/service-combobox.tsx apps/web/test/service-combobox.test.tsx
git commit -m "feat(web): catalog autocomplete combobox"
```

---

### Task 3: SubscriptionForm (shared add/edit)

The core form. Manages field state, builds a `NewSubscription` (create) or full patch (edit), writes via the repository, surfaces validation errors inline, and calls `onSaved` on success.

**Files:** Create `apps/web/src/components/subscription-form.tsx`; Test `apps/web/test/subscription-form.test.tsx`.

- [ ] **Step 1: Write the failing test** `apps/web/test/subscription-form.test.tsx`

```tsx
import { describe, test, expect, afterEach, beforeEach } from "bun:test";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from "@testing-library/react";
import { SubscriptionForm } from "../src/components/subscription-form";
import { getDb, getRepo } from "../src/data/db";

afterEach(cleanup);
beforeEach(async () => {
  await getDb().subscriptions.clear();
});

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

describe("SubscriptionForm (create)", () => {
  test("creates a subscription from valid input and calls onSaved", async () => {
    let saved = false;
    render(<SubscriptionForm onSaved={() => (saved = true)} />);

    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "Netflix" },
    });
    fill("Cost", "15.49");
    fill("Anchor date", "2024-01-31");
    fill("Category", "Streaming");
    fireEvent.click(screen.getByRole("button", { name: /save/i }));

    await waitFor(async () => {
      const all = await getRepo().list();
      expect(all).toHaveLength(1);
    });
    const all = await getRepo().list();
    expect(all[0]?.name).toBe("Netflix");
    expect(all[0]?.cost).toBe(15.49);
    expect(saved).toBe(true);
  });

  test("shows an inline error and saves nothing when validation fails", async () => {
    render(<SubscriptionForm onSaved={() => {}} />);
    // name left blank, cost negative
    fill("Cost", "-5");
    fill("Anchor date", "2024-01-31");
    fireEvent.click(screen.getByRole("button", { name: /save/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeDefined();
    });
    expect(await getRepo().list()).toHaveLength(0);
  });
});

describe("SubscriptionForm (edit)", () => {
  test("prefills from an existing subscription and updates it", async () => {
    const created = await getRepo().create({
      name: "Spotify",
      cost: 11.99,
      currency: "USD",
      intervalUnit: "month",
      intervalCount: 1,
      anchorDate: "2024-02-15",
      category: "Music",
    });
    let saved = false;
    render(
      <SubscriptionForm initial={created} onSaved={() => (saved = true)} />,
    );
    expect((screen.getByLabelText("Cost") as HTMLInputElement).value).toBe(
      "11.99",
    );
    fill("Cost", "13.99");
    fireEvent.click(screen.getByRole("button", { name: /save/i }));

    await waitFor(async () => {
      const updated = await getRepo().get(created.id);
      expect(updated?.cost).toBe(13.99);
    });
    expect(saved).toBe(true);
  });
});
```

- [ ] **Step 2: Run, confirm FAIL** — `bun test apps/web/test/subscription-form.test.tsx`.

- [ ] **Step 3: Implement** `apps/web/src/components/subscription-form.tsx`

```tsx
"use client";
import { useState } from "react";
import type {
  NewSubscription,
  Subscription,
  SubscriptionStatus,
  IntervalUnit,
} from "@subtracker/store";
import { getRepo } from "@/data/db";
import { CURRENCIES } from "@/lib/currencies";
import { STATUSES, statusLabel } from "@/lib/status";
import { ServiceCombobox } from "./service-combobox";

const UNITS: IntervalUnit[] = ["day", "week", "month", "year"];

interface SubscriptionFormProps {
  initial?: Subscription;
  onSaved: () => void;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function SubscriptionForm({ initial, onSaved }: SubscriptionFormProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [serviceId, setServiceId] = useState(initial?.serviceId ?? "");
  const [category, setCategory] = useState(initial?.category ?? "");
  const [cost, setCost] = useState(initial ? String(initial.cost) : "");
  const [currency, setCurrency] = useState(initial?.currency ?? "USD");
  const [intervalUnit, setIntervalUnit] = useState<IntervalUnit>(
    initial?.intervalUnit ?? "month",
  );
  const [intervalCount, setIntervalCount] = useState(
    initial ? String(initial.intervalCount) : "1",
  );
  const [anchorDate, setAnchorDate] = useState(initial?.anchorDate ?? today());
  const [status, setStatus] = useState<SubscriptionStatus>(
    initial?.status ?? "active",
  );
  const [trialEndDate, setTrialEndDate] = useState(initial?.trialEndDate ?? "");
  const [paymentLabel, setPaymentLabel] = useState(initial?.paymentLabel ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [reminderEnabled, setReminderEnabled] = useState(
    initial?.reminderConfig.enabled ?? false,
  );
  const [reminderDays, setReminderDays] = useState(
    initial ? String(initial.reminderConfig.daysBefore) : "3",
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const payload: NewSubscription = {
      name: name.trim(),
      serviceId: serviceId || undefined,
      category: category.trim(),
      cost: Number(cost),
      currency,
      intervalUnit,
      intervalCount: Number(intervalCount),
      anchorDate,
      status,
      trialEndDate: trialEndDate || undefined,
      paymentLabel: paymentLabel.trim() || undefined,
      notes: notes.trim() || undefined,
      reminderConfig: {
        enabled: reminderEnabled,
        daysBefore: Number(reminderDays),
      },
    };
    try {
      if (initial) {
        await getRepo().update(initial.id, payload);
      } else {
        await getRepo().create(payload);
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setSaving(false);
    }
  }

  const field = "mb-4 flex flex-col gap-1";
  const inputCls =
    "rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]";
  const labelCls = "text-sm font-medium text-[var(--color-muted)]";

  return (
    <form onSubmit={handleSubmit} className="max-w-lg">
      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-500"
        >
          {error}
        </p>
      )}

      <div className={field}>
        <label className={labelCls} htmlFor="name">
          Name
        </label>
        <ServiceCombobox
          value={name}
          onChange={(v) => {
            setName(v);
            setServiceId("");
          }}
          onSelectService={(svc) => {
            setName(svc.name);
            setCategory(svc.category);
            setServiceId(svc.id);
          }}
        />
      </div>

      <div className={field}>
        <label className={labelCls} htmlFor="category">
          Category
        </label>
        <input
          id="category"
          className={inputCls}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        />
      </div>

      <div className="flex gap-3">
        <div className={field + " flex-1"}>
          <label className={labelCls} htmlFor="cost">
            Cost
          </label>
          <input
            id="cost"
            type="number"
            step="0.01"
            className={inputCls}
            value={cost}
            onChange={(e) => setCost(e.target.value)}
          />
        </div>
        <div className={field + " flex-1"}>
          <label className={labelCls} htmlFor="currency">
            Currency
          </label>
          <select
            id="currency"
            className={inputCls}
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex gap-3">
        <div className={field + " flex-1"}>
          <label className={labelCls} htmlFor="intervalCount">
            Every
          </label>
          <input
            id="intervalCount"
            type="number"
            min="1"
            className={inputCls}
            value={intervalCount}
            onChange={(e) => setIntervalCount(e.target.value)}
          />
        </div>
        <div className={field + " flex-1"}>
          <label className={labelCls} htmlFor="intervalUnit">
            Unit
          </label>
          <select
            id="intervalUnit"
            className={inputCls}
            value={intervalUnit}
            onChange={(e) => setIntervalUnit(e.target.value as IntervalUnit)}
          >
            {UNITS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className={field}>
        <label className={labelCls} htmlFor="anchorDate">
          Anchor date
        </label>
        <input
          id="anchorDate"
          type="date"
          className={inputCls}
          value={anchorDate}
          onChange={(e) => setAnchorDate(e.target.value)}
        />
      </div>

      <div className="flex gap-3">
        <div className={field + " flex-1"}>
          <label className={labelCls} htmlFor="status">
            Status
          </label>
          <select
            id="status"
            className={inputCls}
            value={status}
            onChange={(e) => setStatus(e.target.value as SubscriptionStatus)}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </select>
        </div>
        <div className={field + " flex-1"}>
          <label className={labelCls} htmlFor="trialEndDate">
            Trial ends (optional)
          </label>
          <input
            id="trialEndDate"
            type="date"
            className={inputCls}
            value={trialEndDate}
            onChange={(e) => setTrialEndDate(e.target.value)}
          />
        </div>
      </div>

      <div className={field}>
        <label className="flex items-center gap-2 text-sm text-[var(--color-text)]">
          <input
            type="checkbox"
            checked={reminderEnabled}
            onChange={(e) => setReminderEnabled(e.target.checked)}
          />
          Remind me before renewal
        </label>
        {reminderEnabled && (
          <div className="mt-2 flex items-center gap-2">
            <input
              aria-label="Days before"
              type="number"
              min="0"
              className={inputCls + " w-20"}
              value={reminderDays}
              onChange={(e) => setReminderDays(e.target.value)}
            />
            <span className="text-sm text-[var(--color-muted)]">
              days before
            </span>
          </div>
        )}
      </div>

      <div className={field}>
        <label className={labelCls} htmlFor="paymentLabel">
          Payment label (optional)
        </label>
        <input
          id="paymentLabel"
          className={inputCls}
          placeholder="e.g. Visa ••1234"
          value={paymentLabel}
          onChange={(e) => setPaymentLabel(e.target.value)}
        />
      </div>

      <div className={field}>
        <label className={labelCls} htmlFor="notes">
          Notes (optional)
        </label>
        <textarea
          id="notes"
          className={inputCls}
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="rounded-lg bg-[var(--color-accent)] px-5 py-2 font-semibold text-white disabled:opacity-60"
      >
        {saving ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
```

- [ ] **Step 4: Run, confirm PASS** — `bun test apps/web/test/subscription-form.test.tsx`. All three tests pass. If `getByLabelText` can't find a field because the label/input association differs, fix the association (htmlFor/id or aria-label) — do not weaken the test.

- [ ] **Step 5: Commit**
```bash
git add apps/web/src/components/subscription-form.tsx apps/web/test/subscription-form.test.tsx
git commit -m "feat(web): shared add/edit subscription form with inline validation"
```

---

### Task 4: List page — rows, status badge, empty state, actions

**Files:** Create `apps/web/src/components/status-badge.tsx`, `apps/web/src/components/empty-state.tsx`, `apps/web/src/components/subscription-row.tsx`, `apps/web/src/app/subscriptions/page.tsx`; Test `apps/web/test/subscriptions-page.test.tsx`.

- [ ] **Step 1: Write the failing test** `apps/web/test/subscriptions-page.test.tsx`

```tsx
import { describe, test, expect, afterEach, beforeEach } from "bun:test";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from "@testing-library/react";
import SubscriptionsPage from "../src/app/subscriptions/page";
import { getDb, getRepo } from "../src/data/db";

afterEach(cleanup);
beforeEach(async () => {
  await getDb().subscriptions.clear();
});

describe("SubscriptionsPage", () => {
  test("shows the empty state when there are no subscriptions", async () => {
    render(<SubscriptionsPage />);
    await waitFor(() => {
      expect(screen.getByText(/no subscriptions yet/i)).toBeDefined();
    });
  });

  test("lists subscriptions with formatted cost and status", async () => {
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
    render(<SubscriptionsPage />);
    await waitFor(() => {
      expect(screen.getByText("Netflix")).toBeDefined();
    });
    expect(screen.getByText("$15.49")).toBeDefined();
    expect(screen.getByText("Active")).toBeDefined();
  });

  test("deletes a subscription", async () => {
    const created = await getRepo().create({
      name: "Spotify",
      cost: 11.99,
      currency: "USD",
      intervalUnit: "month",
      intervalCount: 1,
      anchorDate: "2024-02-15",
      category: "Music",
    });
    render(<SubscriptionsPage />);
    await waitFor(() => expect(screen.getByText("Spotify")).toBeDefined());
    fireEvent.click(screen.getByRole("button", { name: /delete spotify/i }));
    await waitFor(async () => {
      expect(await getRepo().get(created.id)).toBeUndefined();
    });
  });
});
```

- [ ] **Step 2: Run, confirm FAIL** — `bun test apps/web/test/subscriptions-page.test.tsx`.

- [ ] **Step 3: Implement**

`apps/web/src/components/status-badge.tsx`:
```tsx
import type { SubscriptionStatus } from "@subtracker/store";
import { statusLabel } from "@/lib/status";

const TONE: Record<SubscriptionStatus, string> = {
  active: "bg-[var(--color-accent)] text-white",
  trial: "bg-amber-500 text-white",
  paused: "bg-[var(--color-surface)] text-[var(--color-muted)]",
  cancelled:
    "bg-[var(--color-surface)] text-[var(--color-muted)] line-through",
};

export function StatusBadge({ status }: { status: SubscriptionStatus }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-medium ${TONE[status]}`}
    >
      {statusLabel(status)}
    </span>
  );
}
```

`apps/web/src/components/empty-state.tsx`:
```tsx
import Link from "next/link";

export function EmptyState() {
  return (
    <div className="rounded-xl border border-dashed border-[var(--color-border)] p-10 text-center">
      <p className="text-lg font-medium">No subscriptions yet</p>
      <p className="mt-1 text-sm text-[var(--color-muted)]">
        Add your first subscription to start tracking your spending.
      </p>
      <Link
        href="/subscriptions/new"
        className="mt-4 inline-block rounded-lg bg-[var(--color-accent)] px-4 py-2 text-sm font-semibold text-white"
      >
        Add subscription
      </Link>
    </div>
  );
}
```

`apps/web/src/components/subscription-row.tsx`:
```tsx
"use client";
import Link from "next/link";
import type { Subscription } from "@subtracker/store";
import { nextChargeFor } from "@subtracker/store";
import { getServiceById } from "@subtracker/catalog";
import { getRepo } from "@/data/db";
import { formatMoney } from "@/lib/format";
import { StatusBadge } from "./status-badge";

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function SubscriptionRow({ sub }: { sub: Subscription }) {
  const next = nextChargeFor(sub, today());
  const cancelUrl = sub.serviceId
    ? getServiceById(sub.serviceId)?.cancelUrl
    : undefined;

  return (
    <li className="flex items-center gap-4 border-b border-[var(--color-border)] py-3">
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="font-medium text-[var(--color-text)]">
            {sub.name}
          </span>
          <StatusBadge status={sub.status} />
        </div>
        <div className="text-sm text-[var(--color-muted)]">
          {sub.category} · next charge {next}
        </div>
      </div>
      <div className="text-right font-semibold text-[var(--color-text)]">
        {formatMoney(sub.cost, sub.currency)}
      </div>
      <div className="flex items-center gap-2">
        {cancelUrl && (
          <a
            href={cancelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-[var(--color-accent)]"
          >
            Cancel guide
          </a>
        )}
        <Link
          href={`/subscriptions/${sub.id}/edit`}
          className="text-sm text-[var(--color-muted)] hover:text-[var(--color-text)]"
        >
          Edit
        </Link>
        <button
          type="button"
          aria-label={`Delete ${sub.name}`}
          onClick={() => getRepo().remove(sub.id)}
          className="text-sm text-[var(--color-muted)] hover:text-rose-500"
        >
          Delete
        </button>
      </div>
    </li>
  );
}
```

`apps/web/src/app/subscriptions/page.tsx`:
```tsx
"use client";
import Link from "next/link";
import { useSubscriptions } from "@/data/hooks";
import { SubscriptionRow } from "@/components/subscription-row";
import { EmptyState } from "@/components/empty-state";

export default function SubscriptionsPage() {
  const subs = useSubscriptions();

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Subscriptions</h1>
        <Link
          href="/subscriptions/new"
          className="rounded-lg bg-[var(--color-accent)] px-4 py-2 text-sm font-semibold text-white"
        >
          Add
        </Link>
      </div>

      {subs === undefined ? (
        <p className="text-[var(--color-muted)]">Loading…</p>
      ) : subs.length === 0 ? (
        <EmptyState />
      ) : (
        <ul>
          {subs.map((sub) => (
            <SubscriptionRow key={sub.id} sub={sub} />
          ))}
        </ul>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Run, confirm PASS** — `bun test apps/web/test/subscriptions-page.test.tsx`. All three tests pass (empty state, list with formatted cost + status, delete). If the live-query list doesn't refresh after delete within `waitFor`, verify `getRepo().remove` resolves and the hook re-queries — report if it doesn't.

- [ ] **Step 5: Commit**
```bash
git add apps/web/src/components/status-badge.tsx apps/web/src/components/empty-state.tsx apps/web/src/components/subscription-row.tsx apps/web/src/app/subscriptions/page.tsx apps/web/test/subscriptions-page.test.tsx
git commit -m "feat(web): subscriptions list with rows, status badges, empty state, delete"
```

---

### Task 5: Add/Edit routes + wire-up + full verification

**Files:** Create `apps/web/src/app/subscriptions/new/page.tsx`, `apps/web/src/app/subscriptions/[id]/edit/page.tsx`.

- [ ] **Step 1: `apps/web/src/app/subscriptions/new/page.tsx`**

```tsx
"use client";
import { useRouter } from "next/navigation";
import { SubscriptionForm } from "@/components/subscription-form";

export default function NewSubscriptionPage() {
  const router = useRouter();
  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Add subscription</h1>
      <SubscriptionForm onSaved={() => router.push("/subscriptions")} />
    </div>
  );
}
```

- [ ] **Step 2: `apps/web/src/app/subscriptions/[id]/edit/page.tsx`**

```tsx
"use client";
import { use } from "react";
import { useRouter } from "next/navigation";
import { useSubscription } from "@/data/hooks";
import { SubscriptionForm } from "@/components/subscription-form";

export default function EditSubscriptionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const sub = useSubscription(id);

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Edit subscription</h1>
      {sub === undefined ? (
        <p className="text-[var(--color-muted)]">Loading…</p>
      ) : (
        <SubscriptionForm
          initial={sub}
          onSaved={() => router.push("/subscriptions")}
        />
      )}
    </div>
  );
}
```
Note: Next 16 passes `params` as a Promise to page components; unwrap with React's `use()`. If the installed Next version provides `params` synchronously instead, adapt (drop `use()`), and report which applied.

- [ ] **Step 3: Build + full test run**

Run: `cd apps/web && bun run build` then (repo root) `bun test`.
Expected: build green with the new routes (`/subscriptions`, `/subscriptions/new`, `/subscriptions/[id]/edit`); all tests pass. Report counts.

- [ ] **Step 4: Headless route smoke** — confirm pages render server-side without crashing:
```
cd apps/web && (bun run dev > /tmp/recurr-4b.log 2>&1 &) ; sleep 8 ; for p in /subscriptions /subscriptions/new ; do curl -s -o /dev/null -w "$p:%{http_code}\n" http://localhost:3000$p ; done ; pkill -f "next dev" || true
```
Expected: `/subscriptions:200` and `/subscriptions/new:200`. (The dynamic edit route needs an id; skip curling it — it is covered by the form edit test.) Report the codes and adjust the port if the dev log shows a different one.

- [ ] **Step 5: Commit**
```bash
git add apps/web/src/app/subscriptions/new/page.tsx "apps/web/src/app/subscriptions/[id]/edit/page.tsx"
git commit -m "feat(web): add and edit subscription routes"
```

---

## Self-Review

**Spec coverage (4b slice):**
- Manual add/edit/delete with catalog autocomplete → ServiceCombobox (T2) + SubscriptionForm (T3) + routes (T5) + delete in row (T4). ✓
- List with logo placeholder/name/category/next-charge/cost/status → SubscriptionRow (T4), next-charge via `nextChargeFor`, cost via `formatMoney`. ✓ (Logo is a placeholder/omitted — assets deferred per spec; name+category shown.)
- Currency picker, interval, anchor date, status, trial end, reminder fields, notes, payment label → SubscriptionForm (T3). ✓
- Inline validation surfacing repository/core errors → form try/catch → `role="alert"` (T3). ✓
- Status changes → editable via the form's Status field (T3); (a dedicated inline status menu on the row is optional polish, not required — editing covers it). ✓
- Cancel-guide links → SubscriptionRow uses `getServiceById(serviceId)?.cancelUrl` (T4). ✓
- Empty state → EmptyState (T4). ✓
- *Deferred to 4c:* dashboard totals, calendar, CSV export, base-currency setting, PWA manifest.

**Placeholder scan:** No TBD/TODO. Pure helpers and components have complete code; tests assert real behavior (create/edit/delete round-trips through the repository, validation error shown, formatting exact).

**Type consistency:** `NewSubscription`/`Subscription`/`SubscriptionStatus`/`IntervalUnit` come from `@subtracker/store`; `CatalogService`/`searchServices`/`getServiceById` from `@subtracker/catalog`; `getRepo`/`getDb` and `useSubscriptions`/`useSubscription` from 4a. `formatMoney`, `CURRENCIES`, `STATUSES`/`statusLabel` defined in T1 and consumed by T3/T4. The form builds a `NewSubscription` and passes it to both `create` and `update` (update accepts the superset as a patch; cost-history only appends when cost/currency actually change — handled in the repository). `ServiceCombobox` props (`value`/`onChange`/`onSelectService`) match between T2 and its use in T3. Labels match `getByLabelText` queries (htmlFor/id pairs, plus aria-label for "Days before" and "Delete <name>").
