# Calendar Redesign & UI Polish — Design Spec

**Status:** Approved (visual mockup confirmed 2026-06-16, agenda layout = option B). Pending implementation planning.
**Supersedes:** the calendar items in `docs/superpowers/specs/2026-06-16-ui-polish-backlog.md` (this is the worked-out design for items 1–3; item 4 included).
**Scope:** A focused redesign of the `/calendar` screen plus a small cross-cutting heading-weight tweak. No data-layer or package changes — `chargesForMonth` / `upcomingList` already provide everything needed.

---

## Goals (from the user's 4 notes)

1. Calendar is too big and too empty → denser, bounded grid.
2. "Upcoming" list at the bottom is bad UX → **Google-Calendar style**: charges as chips inside day cells + a side "Upcoming" agenda panel.
3. Prev/next-month spillover cells have no date → fill them with greyed day numbers.
4. Headings not bold enough → bump weight.

## Design

### Calendar grid (`MonthCalendar`)
- **Cell sizing:** replace `aspect-square` with a compact fixed min-height (`min-h-[72px]` desktop, a touch smaller on mobile). Cap the calendar column width on desktop so it doesn't sprawl; the side agenda takes the remaining space.
- **Spillover days:** compute the previous month's trailing days (`new Date(year, month0, 0).getDate()`) and the next month's leading days. Render leading/trailing cells with their **muted** day number (`text-[var(--color-muted)]`, dimmer border, no chips) so the grid reads as a continuous 6×7 (or 5×7) calendar with no blanks.
- **In-cell charge chips:** each charge in a day renders as a small accent-tinted chip showing `name · amount` (amount via `formatMoney`), truncated. When a day has more charges than fit (cap at 2 visible), show a **"+N more"** muted line. Today's cell gets an accent outline.
- **Charge data:** `chargesForMonth(subs, year, month0)` already returns `{day, name, cost, currency}[]`; group it by `day` for rendering. (Grouping can live in the component or a tiny pure helper.)

### Month navigation (page)
- The page holds `{year, month0}` in state, defaulting to the current month. Prev / Today / Next controls update it. `chargesForMonth` is recomputed for the viewed month.
- The **side agenda always shows "what's next from now"** (`upcomingList(subs, today, N)`), independent of the viewed month — it's a forward-looking agenda, not tied to navigation.

### Side agenda panel (option B)
- **Desktop (`lg+`):** two-column layout — calendar grid on the left, a compact **"Upcoming"** agenda panel on the right listing the next ~8 charges (date · name · amount).
- **Mobile:** single column — the agenda **stacks below** the calendar (no side-by-side), so it stays usable on small screens.
- This replaces the current full-width bottom list.

### Headings (cross-cutting, item 4)
- Page `<h1>`: `font-semibold` → `font-bold` (keep size). Section `<h2>`: bump to `font-semibold` where currently lighter. Apply consistently across all pages (dashboard, subscriptions, calendar, settings, new/edit). Keep it simple — a className change; a shared heading component is optional and not required.

## Components & files
- `apps/web/src/components/month-calendar.tsx` — denser cells, spillover days, in-cell chips, today outline, "+N more".
- `apps/web/src/app/calendar/page.tsx` — month nav state + two-column (calendar + agenda) responsive layout; remove the old bottom list.
- `apps/web/src/components/` — optional small `upcoming-agenda.tsx` for the side panel (or inline in the page).
- Heading className bumps across the page files listed above.
- `apps/web/src/lib/calendar.ts` — unchanged logic; may add a tiny pure `groupByDay(charges)` helper (tested) if it keeps the component clean.

## Testing
- **Pure:** if a `groupByDay` helper is added, unit-test it (one day with multiple charges → grouped; empty → empty). Existing `chargesForMonth`/`upcomingList` tests stay green.
- **Component (`MonthCalendar`):** renders the correct number of day cells including spillover; a charged day shows its chip text (`name · amount`); a day with >2 charges shows "+N more"; spillover cells show muted numbers.
- **Component (calendar page):** renders the agenda with an upcoming charge; month nav (click "next") advances the displayed month label and recomputes the grid.
- All run under the existing happy-dom + Testing Library harness; data tests `clear()` the DB in `beforeEach`. Full `bun test` stays green; `bun run build` green.

## Out of scope
- No changes to the billing engine, store, fx, or catalog. No week/day views (month only). No drag/drop. Logo assets still deferred. The broader Stage-2 carry-forwards (PWA maskable icons, dynamic theme-color, JSON export, trial-on-dashboard) remain separate.

## Acceptance
The calendar reads like a compact month calendar with charges shown inside the days (chips + "+N more"), greyed spillover dates filling the grid, a side "Upcoming" agenda (stacking on mobile), month navigation, and bolder headings across the app — with all tests and the build green.
