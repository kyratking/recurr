# Calendar Redesign & UI Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the `/calendar` screen to a Google-Calendar style (denser bounded grid, charges as in-cell chips, greyed spillover days, month navigation, a side "Upcoming" agenda) and bump heading weight app-wide.

**Architecture:** Pure presentational changes on the existing Next 16 app. No data-layer/package changes — `chargesForMonth`/`upcomingList` already supply the data; a small pure `groupByDay` helper is added for clean per-cell rendering. The calendar page gains month-navigation state; the side agenda always shows "what's next from today" (independent of the viewed month).

**Tech Stack:** Next 16 App Router, React 19, Tailwind v4. Tests: `bun:test` + happy-dom + Testing Library. Run tests from repo root (`bun test`); app build `cd apps/web && bun run build`.

**Spec:** `docs/superpowers/specs/2026-06-16-calendar-polish-design.md`.

---

### Task 1: `groupByDay` pure helper

**Files:** Modify `apps/web/src/lib/calendar.ts`; Test `apps/web/test/calendar.test.ts` (append).

- [ ] **Step 1: Append the failing tests** to `apps/web/test/calendar.test.ts`

```ts
import { groupByDay } from "../src/lib/calendar";
import type { DayCharge } from "../src/lib/calendar";

describe("groupByDay", () => {
  test("groups charges by their day, preserving order", () => {
    const charges: DayCharge[] = [
      { day: 15, name: "Adobe", cost: 54.99, currency: "USD" },
      { day: 1, name: "Spotify", cost: 11.99, currency: "USD" },
      { day: 15, name: "iCloud", cost: 2.99, currency: "USD" },
    ];
    const map = groupByDay(charges);
    expect(map.get(1)?.map((c) => c.name)).toEqual(["Spotify"]);
    expect(map.get(15)?.map((c) => c.name)).toEqual(["Adobe", "iCloud"]);
  });

  test("returns an empty map for no charges", () => {
    expect(groupByDay([]).size).toBe(0);
  });
});
```

- [ ] **Step 2: Run, confirm FAIL** — `bun test apps/web/test/calendar.test.ts` (groupByDay not exported).

- [ ] **Step 3: Add to `apps/web/src/lib/calendar.ts`** (append; keep existing exports)

```ts
/** Group charges by day-of-month, preserving input order within each day. */
export function groupByDay(charges: DayCharge[]): Map<number, DayCharge[]> {
  const map = new Map<number, DayCharge[]>();
  for (const c of charges) {
    const list = map.get(c.day) ?? [];
    list.push(c);
    map.set(c.day, list);
  }
  return map;
}
```

- [ ] **Step 4: Run, confirm PASS** — `bun test apps/web/test/calendar.test.ts` (existing + 2 new pass).

- [ ] **Step 5: Commit**
```bash
git add apps/web/src/lib/calendar.ts apps/web/test/calendar.test.ts
git commit -m "feat(web): groupByDay helper for per-cell calendar rendering"
```

---

### Task 2: `MonthCalendar` redesign — spillover days, in-cell chips, denser

Replace the dot-per-day grid with a Google-Calendar style month grid.

**Files:** Rewrite `apps/web/src/components/month-calendar.tsx`; Test `apps/web/test/month-calendar.test.tsx` (new).

- [ ] **Step 1: Write the failing test** `apps/web/test/month-calendar.test.tsx`

```tsx
import { describe, test, expect, afterEach } from "bun:test";
import { render, screen, cleanup } from "@testing-library/react";
import { MonthCalendar } from "../src/components/month-calendar";
import type { DayCharge } from "../src/lib/calendar";

afterEach(cleanup);

// June 2026: the 1st is a Monday, so one leading spillover cell (May 31),
// 30 current days, 4 trailing (Jul 1-4) = 35 cells total. June has no 31st,
// so "31" can only be the May spillover day.
const YEAR = 2026;
const MONTH0 = 5;

describe("MonthCalendar", () => {
  test("renders a full 7-column grid including spillover cells", () => {
    render(<MonthCalendar year={YEAR} month0={MONTH0} charges={[]} />);
    expect(screen.getAllByTestId("cal-cell")).toHaveLength(35);
    // May 31 spillover day number is shown (June has no 31st)
    expect(screen.getByText("31")).toBeDefined();
  });

  test("shows a charge as an in-cell chip with name and amount", () => {
    const charges: DayCharge[] = [
      { day: 30, name: "Netflix", cost: 15.49, currency: "USD" },
    ];
    render(<MonthCalendar year={YEAR} month0={MONTH0} charges={charges} />);
    expect(screen.getByText("Netflix · $15.49")).toBeDefined();
  });

  test("collapses extra charges into a +N more line", () => {
    const charges: DayCharge[] = [
      { day: 10, name: "A", cost: 1, currency: "USD" },
      { day: 10, name: "B", cost: 2, currency: "USD" },
      { day: 10, name: "C", cost: 3, currency: "USD" },
    ];
    render(<MonthCalendar year={YEAR} month0={MONTH0} charges={charges} />);
    expect(screen.getByText("+1 more")).toBeDefined();
  });

  test("marks today when todayDay is provided", () => {
    const { container } = render(
      <MonthCalendar year={YEAR} month0={MONTH0} charges={[]} todayDay={16} />,
    );
    expect(container.querySelector('[aria-current="date"]')).not.toBeNull();
  });
});
```

- [ ] **Step 2: Run, confirm FAIL** — `bun test apps/web/test/month-calendar.test.tsx`.

- [ ] **Step 3: Rewrite** `apps/web/src/components/month-calendar.tsx`

```tsx
"use client";
import { groupByDay } from "@/lib/calendar";
import type { DayCharge } from "@/lib/calendar";
import { formatMoney } from "@/lib/format";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MAX_CHIPS = 2;

interface Cell {
  day: number;
  current: boolean;
}

export function MonthCalendar({
  year,
  month0,
  charges,
  todayDay,
}: {
  year: number;
  month0: number;
  charges: DayCharge[];
  todayDay?: number | null;
}) {
  const daysInMonth = new Date(year, month0 + 1, 0).getDate();
  const firstWeekday = new Date(year, month0, 1).getDay();
  const prevMonthDays = new Date(year, month0, 0).getDate();
  const byDay = groupByDay(charges);

  const cells: Cell[] = [];
  // leading days from the previous month
  for (let i = 0; i < firstWeekday; i += 1) {
    cells.push({ day: prevMonthDays - firstWeekday + 1 + i, current: false });
  }
  // this month
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push({ day: d, current: true });
  }
  // trailing days from the next month to fill the final week
  let nextDay = 1;
  while (cells.length % 7 !== 0) {
    cells.push({ day: nextDay, current: false });
    nextDay += 1;
  }

  return (
    <div className="w-full">
      <div className="grid grid-cols-7 gap-1.5 text-xs uppercase tracking-wide text-[var(--color-muted)]">
        {WEEKDAYS.map((w) => (
          <div key={w} className="px-1 py-1">
            {w}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((cell, i) => {
          const dayCharges = cell.current ? (byDay.get(cell.day) ?? []) : [];
          const isToday = cell.current && todayDay === cell.day;
          return (
            <div
              key={i}
              data-testid="cal-cell"
              aria-current={isToday ? "date" : undefined}
              className={[
                "min-h-[72px] rounded-lg border p-1.5 text-sm",
                cell.current
                  ? "border-[var(--color-border)]"
                  : "border-[var(--color-border)]/40",
                isToday ? "outline outline-2 outline-[var(--color-accent)]" : "",
              ].join(" ")}
            >
              <div
                className={
                  cell.current
                    ? "text-xs text-[var(--color-text)]"
                    : "text-xs text-[var(--color-muted)]"
                }
              >
                {cell.day}
              </div>
              <div className="mt-1 space-y-1">
                {dayCharges.slice(0, MAX_CHIPS).map((c, j) => (
                  <div
                    key={j}
                    title={`${c.name} · ${formatMoney(c.cost, c.currency)}`}
                    className="truncate rounded bg-[var(--color-accent)]/15 px-1.5 py-0.5 text-[10px] text-[var(--color-accent)]"
                  >
                    {c.name} · {formatMoney(c.cost, c.currency)}
                  </div>
                ))}
                {dayCharges.length > MAX_CHIPS && (
                  <div className="text-[10px] text-[var(--color-muted)]">
                    +{dayCharges.length - MAX_CHIPS} more
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
```

Note: the chip text node is the single string `"{name} · {amount}"`, so `getByText("Netflix · $15.49")` matches it. The `aria-current="date"` marks today.

- [ ] **Step 4: Run, confirm PASS** — `bun test apps/web/test/month-calendar.test.tsx` (4 pass). If the cell count differs, recheck the leading/trailing math against June 2026 (1 leading + 30 + 4 trailing = 35) and report rather than weaken.

- [ ] **Step 5: Build + commit**
```bash
cd apps/web && bun run build   # green
git add apps/web/src/components/month-calendar.tsx apps/web/test/month-calendar.test.tsx
git commit -m "feat(web): Google-Calendar style month grid (in-cell chips, spillover days)"
```

---

### Task 3: Calendar page — month nav + side agenda layout

**Files:** Rewrite `apps/web/src/app/calendar/page.tsx`; Rewrite `apps/web/test/calendar-page.test.tsx`.

- [ ] **Step 1: Rewrite the test** `apps/web/test/calendar-page.test.tsx`

```tsx
import { describe, test, expect, afterEach, beforeEach } from "bun:test";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import CalendarPage from "../src/app/calendar/page";
import { getDb, getRepo } from "../src/data/db";

afterEach(cleanup);
beforeEach(async () => {
  await getDb().subscriptions.clear();
});

describe("Calendar page", () => {
  test("shows the Upcoming agenda with an active sub's charge", async () => {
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
    // appears in the agenda (its own text node)
    expect(screen.getByText("Netflix")).toBeDefined();
  });

  test("month navigation changes the displayed month", async () => {
    render(<CalendarPage />);
    await waitFor(() => {
      expect(screen.getByTestId("cal-month-label")).toBeDefined();
    });
    const before = screen.getByTestId("cal-month-label").textContent;
    fireEvent.click(screen.getByRole("button", { name: /next month/i }));
    const after = screen.getByTestId("cal-month-label").textContent;
    expect(after).not.toBe(before);
  });
});
```

- [ ] **Step 2: Run, confirm FAIL** — `bun test apps/web/test/calendar-page.test.tsx` (no month label / nav button yet).

- [ ] **Step 3: Rewrite** `apps/web/src/app/calendar/page.tsx`

```tsx
"use client";
import { useState } from "react";
import { useSubscriptions } from "@/data/hooks";
import { chargesForMonth, upcomingList } from "@/lib/calendar";
import { MonthCalendar } from "@/components/month-calendar";
import { formatMoney } from "@/lib/format";

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function CalendarPage() {
  const subs = useSubscriptions();
  const now = new Date();
  const [view, setView] = useState({
    year: now.getFullYear(),
    month0: now.getMonth(),
  });

  if (subs === undefined) {
    return <p className="text-[var(--color-muted)]">Loading…</p>;
  }

  function shift(delta: number) {
    setView((v) => {
      const d = new Date(v.year, v.month0 + delta, 1);
      return { year: d.getFullYear(), month0: d.getMonth() };
    });
  }
  function goToday() {
    const n = new Date();
    setView({ year: n.getFullYear(), month0: n.getMonth() });
  }

  const charges = chargesForMonth(subs, view.year, view.month0);
  const upcoming = upcomingList(subs, todayISO(), 8);
  const todayDay =
    view.year === now.getFullYear() && view.month0 === now.getMonth()
      ? now.getDate()
      : null;
  const monthLabel = new Date(view.year, view.month0, 1).toLocaleString(
    "en-US",
    { month: "long", year: "numeric" },
  );

  const navBtn =
    "rounded-lg border border-[var(--color-border)] px-3 py-1 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)]";

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Calendar</h1>

      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 data-testid="cal-month-label" className="text-lg font-semibold">
              {monthLabel}
            </h2>
            <div className="flex gap-2">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => shift(-1)}
                className={navBtn}
              >
                ‹
              </button>
              <button type="button" onClick={goToday} className={navBtn}>
                Today
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => shift(1)}
                className={navBtn}
              >
                ›
              </button>
            </div>
          </div>
          <MonthCalendar
            year={view.year}
            month0={view.month0}
            charges={charges}
            todayDay={todayDay}
          />
        </div>

        <aside>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-[var(--color-muted)]">
            Upcoming
          </h2>
          {upcoming.length === 0 ? (
            <p className="text-sm text-[var(--color-muted)]">
              No upcoming charges.
            </p>
          ) : (
            <ul className="space-y-2">
              {upcoming.map((u, i) => (
                <li
                  key={i}
                  className="rounded-lg border border-[var(--color-border)] p-2 text-sm"
                >
                  <div className="text-xs text-[var(--color-muted)]">
                    {u.date}
                  </div>
                  <div className="flex justify-between">
                    <span>{u.name}</span>
                    <span className="font-medium">
                      {formatMoney(u.cost, u.currency)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
```

Layout: `lg:grid-cols-[1fr_18rem]` gives a two-column desktop layout (calendar + 18rem agenda) and a single stacked column on mobile (agenda below). The agenda uses `upcomingList(subs, today, 8)` — always "from now", independent of the viewed month.

- [ ] **Step 4: Run, confirm PASS** — `bun test apps/web/test/calendar-page.test.tsx` (2 pass). "Netflix" appears once as its own node in the agenda; the in-cell chip is the combined string `"Netflix · $…"`, so `getByText("Netflix")` stays unambiguous. If it reports multiple matches, make the agenda name its own node (it already is) and report.

- [ ] **Step 5: Build + full test + commit**
```bash
cd apps/web && bun run build   # green
bun test                       # from repo root; report count
git add apps/web/src/app/calendar/page.tsx apps/web/test/calendar-page.test.tsx
git commit -m "feat(web): calendar month navigation + side Upcoming agenda"
```

---

### Task 4: Bolder headings (app-wide)

Page titles should read clearly as headings. Bump every page `<h1>` from `font-semibold` to `font-bold`. (The Calendar h1 is already `font-bold` from Task 3.) Leave the small muted section sub-labels as-is — they're labels, not headings.

**Files:** Modify `apps/web/src/app/page.tsx`, `apps/web/src/app/subscriptions/page.tsx`, `apps/web/src/app/settings/page.tsx`, `apps/web/src/app/subscriptions/new/page.tsx`, `apps/web/src/app/subscriptions/[id]/edit/page.tsx`. (The subscription form's section is fine; only page `<h1>`s change.)

- [ ] **Step 1: Update each page's h1**

In each file, change the page title's class from `text-2xl font-semibold` to `text-2xl font-bold`. Concretely:
- `app/page.tsx`: `<h1 className="text-2xl font-semibold">Dashboard</h1>` → `font-bold`.
- `app/subscriptions/page.tsx`: the `<h1 ...>Subscriptions</h1>` → `font-bold`.
- `app/settings/page.tsx`: `<h1 className="mb-6 text-2xl font-semibold">Settings</h1>` → `font-bold`.
- `app/subscriptions/new/page.tsx`: `<h1 className="mb-6 text-2xl font-semibold">Add subscription</h1>` → `font-bold`.
- `app/subscriptions/[id]/edit/page.tsx`: `<h1 className="mb-6 text-2xl font-semibold">Edit subscription</h1>` → `font-bold`.

Use a targeted replace per file (match the existing `text-2xl font-semibold` on the h1). Do not change other elements.

- [ ] **Step 2: Verify no `font-semibold` h1 remains**

Run: `grep -rn 'text-2xl font-semibold' apps/web/src/app` — expected: no matches (all page titles now `font-bold`). If a match remains, fix it.

- [ ] **Step 3: Build + full test**

Run: `cd apps/web && bun run build` (green), then (repo root) `bun test` (all pass; no test changes expected — heading class is cosmetic). Report count.

- [ ] **Step 4: Commit**
```bash
git add apps/web/src/app/page.tsx apps/web/src/app/subscriptions/page.tsx apps/web/src/app/settings/page.tsx apps/web/src/app/subscriptions/new/page.tsx "apps/web/src/app/subscriptions/[id]/edit/page.tsx"
git commit -m "style(web): bolder page headings (font-semibold -> font-bold)"
```

---

## Self-Review

**Spec coverage:**
- #1 denser/bounded grid → `min-h-[72px]` cells, `w-full` grid in a bounded `lg:grid-cols-[1fr_18rem]` column (T2, T3). ✓
- #2 GCal-style in-cell chips + side agenda (option B, stacks on mobile) → MonthCalendar chips (T2) + two-column page with `<aside>` agenda (T3); old bottom list removed. ✓
- #3 spillover days with greyed numbers → leading/trailing cells with muted day numbers (T2). ✓
- #4 bolder headings → h1 `font-bold` app-wide (T4). ✓
- Bonus: month navigation (prev/today/next) (T3). ✓

**Placeholder scan:** No TBD/TODO. Pure helper + components have complete code; tests assert real behavior (cell count, chip text, "+N more", today marker, agenda content, nav changes month).

**Type/consistency:** `groupByDay` returns `Map<number, DayCharge[]>` consumed by `MonthCalendar`; `DayCharge`/`UpcomingItem` from `lib/calendar.ts` unchanged. `MonthCalendar` props gain `todayDay?: number | null`, passed by the page (computed only when the viewed month is the current month). `formatMoney` reused for chips + agenda. Agenda uses `upcomingList(subs, today, 8)`; grid uses `chargesForMonth(subs, view.year, view.month0)`. The chip text is a single combined node so it never collides with the agenda's standalone name node in tests. `data-testid="cal-cell"` and `data-testid="cal-month-label"` are test hooks. Heading change is class-only, no behavior impact.
```
