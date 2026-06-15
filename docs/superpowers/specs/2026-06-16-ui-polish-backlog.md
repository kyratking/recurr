# UI Polish Backlog (pre–Stage 2)

**Status:** Captured 2026-06-16, not yet implemented. To be addressed before Stage 2 work begins. When ready, turn the calendar items into one implementation plan (they share `month-calendar.tsx` / `calendar/page.tsx`); the heading item is a quick cross-cutting tweak.

These are user-raised observations after the Stage-1 MVP. Each lists the observation, the intended approach, and the files involved. Approaches are my interpretation — confirm/refine before building.

---

## 1. Calendar is too big and too empty

**Observed:** On screen the month grid takes too much space and feels sparse.

**Cause:** `MonthCalendar` uses `aspect-square` cells in a full-width 7-column grid, so each cell scales huge on desktop, and with only a dot per charged day there's lots of whitespace.

**Approach:** Make the grid denser and bounded — replace `aspect-square` with a sensible fixed/min cell height (e.g. `min-h-20`/`min-h-24`), cap the calendar's max width on desktop (e.g. `max-w-3xl`), tighten gaps. Cells should be compact rather than large squares. (This pairs with item 2 — once events render inside cells, the cells justify a modest height instead of being empty squares.)

**Files:** `apps/web/src/components/month-calendar.tsx`, `apps/web/src/app/calendar/page.tsx`.

## 2. "Upcoming charges" list at the bottom — want Google-Calendar style

**Observed:** The upcoming-charges list sits below the grid, disconnected — bad UX.

**Approach (interpretation — confirm):** Surface charges *in context*, GCal-style, rather than as a separate bottom list:
- Render each charge as a small chip **inside its day cell** (service name + amount, accent-colored), instead of just a dot. Truncate/"+N more" when a day has several.
- Keep a compact agenda only where it adds value — e.g. a side panel (desktop) or a collapsible "this month" summary — not a long list pushed to the bottom.
- Consider month nav (prev/next) while we're in here (currently fixed to the current month).

`chargesForMonth` already returns per-day `{day, name, cost, currency}`, so the data is ready; this is a rendering change.

**Files:** `apps/web/src/components/month-calendar.tsx` (in-cell event chips), `apps/web/src/app/calendar/page.tsx` (layout/agenda placement). `lib/calendar.ts` likely unchanged.

## 3. Previous-month spillover days have no date number

**Observed:** Leading cells before the 1st (and trailing cells after month end) are blank.

**Cause:** `MonthCalendar` pushes `null` for the leading weekday offset and renders nothing.

**Approach:** GCal-style — fill leading cells with the **previous month's trailing day numbers** and trailing cells with the **next month's leading day numbers**, rendered muted/greyed (`text-[var(--color-muted)]`, no charge chips) so the grid reads as a continuous calendar. Compute prev-month day count via `new Date(year, month0, 0).getDate()`.

**Files:** `apps/web/src/components/month-calendar.tsx`.

## 4. Headings not bold enough

**Observed:** Page/section headings don't read as clearly as headings.

**Approach:** Bump weight for emphasis — page `<h1>`s from `font-semibold` → `font-bold` (and/or slightly larger), section `<h2>`s a touch bolder. Keep it consistent across pages; consider a shared heading class/component so it stays uniform.

**Files (h1/h2 across):** `apps/web/src/app/page.tsx`, `apps/web/src/app/subscriptions/page.tsx`, `apps/web/src/app/calendar/page.tsx`, `apps/web/src/app/settings/page.tsx`, `apps/web/src/app/subscriptions/new/page.tsx`, `apps/web/src/app/subscriptions/[id]/edit/page.tsx`, plus section headings in those files.

---

## Related deferrals already noted (Stage-2 carry-forwards in memory)
PWA: split icon into `any` + padded `maskable` PNGs; dynamic `theme_color` per light/dark. Dashboard: surface trial subs (currently excluded from totals). `upcomingList`: decide one-next-per-sub vs full chronological queue. JSON round-trip export alongside CSV.
