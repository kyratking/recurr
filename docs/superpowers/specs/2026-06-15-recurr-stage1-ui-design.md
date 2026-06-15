# Recurr — Stage 1 UI Design Spec

**Status:** Approved (design), pending implementation planning.
**Date:** 2026-06-15
**Scope:** The Stage-1 web UI for the subscription tracker — the final Stage-1 sub-project. Composes the four completed packages (`@subtracker/core`, `@subtracker/store`, `@subtracker/catalog`, `@subtracker/fx`) into a working, demoable, local-first PWA.

> This spec is the cohesive design. Execution is decomposed into three sequential implementation plans (4a / 4b / 4c) — see §9. Each plan is written and executed via the writing-plans → subagent-driven-development flow.

---

## 1. Name & identity

The app is **Recurr**. The name appears in branding, page titles, the PWA manifest, and the `apps/web` package metadata.

## 2. Architecture

A new workspace app **`apps/web`**: Next.js (App Router) + TypeScript + Tailwind CSS v4, installed as a PWA. In Stage 1 it is a **pure client-side, local-first** application — there is no server, no auth, no network dependency for core functionality. It composes the existing packages:

- `@subtracker/core` — billing-date projection (clamp rule) + interval→annual normalization (added here, §4).
- `@subtracker/store` — Dexie/IndexedDB CRUD via `SubscriptionRepository`; the on-device source of truth.
- `@subtracker/catalog` — service autocomplete + cancel links.
- `@subtracker/fx` — currency conversion + multi-currency aggregation.

**Hosting target:** Vercel (static/client PWA). No backend deploy in Stage 1.

## 3. Data layer (React ↔ store)

**Decision:** use `dexie-react-hooks` (`useLiveQuery`) layered over the existing `SubscriptionRepository`.

- Reads: thin hooks (e.g. `useSubscriptions()`, `useSubscription(id)`) backed by `useLiveQuery` so components re-render automatically when IndexedDB changes (add in the form → dashboard total updates with no manual refetch).
- Writes: always go through `SubscriptionRepository` (create/update/setStatus/remove) so validation, runtime status checks, and cost-history tracking stay enforced. `useLiveQuery` provides read-only reactivity on top; it never bypasses the repository.
- A single shared `SubTrackerDB` + `SubscriptionRepository` instance is provided to the app (module singleton or React context).

Rejected alternatives: manual repo calls + React state (stale-data bugs, boilerplate); Zustand/TanStack Query (overkill for local IndexedDB, needless deps).

## 4. Addition to `@subtracker/core`

Add pure, TDD'd cycle math so the dashboard can normalize any subscription to a common period before currency conversion:

- `periodsPerYear(cycle): number` and/or `annualMultiplier(cycle): number` — e.g. monthly → 12, weekly → 52.142857…, yearly → 1, daily → 365.2425, with `intervalCount` dividing in (every-3-months → 4/yr). Derived from `{intervalUnit, intervalCount}` only; no money, no I/O.
- Monthly figure = annual / 12. This keeps "money math" cleanly split: `core` owns frequency, `fx` owns currency, the dashboard composes them.

This belongs with the billing engine (it is frequency math) and is unit-tested with the same rigor as the date functions.

## 5. Theming system (portfolio centerpiece)

A first-class, user-controllable theming layer:

- **Mechanism:** CSS custom properties driven by two attributes on `<html>`: `data-theme` (`light` | `dark`) and `data-accent` (one of the 13 accents). Tailwind v4's CSS-variable theming consumes these.
- **Light/dark:** every accent ships a **dedicated light-mode shade and dark-mode shade** so contrast is guaranteed in both modes (not one color that goes muddy in one mode). Neutral surfaces/text also have light/dark values.
- **13 accents** (default **Violet**), each as a `{ light, dark }` pair:

  | Accent | Light shade | Dark shade |
  |---|---|---|
  | Violet (default) | `#7c3aed` | `#a78bfa` |
  | Indigo | `#4f46e5` | `#818cf8` |
  | Blue | `#2563eb` | `#60a5fa` |
  | Cyan | `#0e7490` | `#22d3ee` |
  | Teal | `#0d9488` | `#2dd4bf` |
  | Emerald | `#059669` | `#34d399` |
  | Lime | `#4d7c0f` | `#a3e635` |
  | Amber | `#b45309` | `#fbbf24` |
  | Orange | `#ea580c` | `#fb923c` |
  | Rose | `#e11d48` | `#fb7185` |
  | Pink | `#db2777` | `#f472b6` |
  | Fuchsia | `#c026d3` | `#e879f9` |
  | Slate | `#475569` | `#94a3b8` |

- **Persistence & defaults:** a `ThemeProvider` reads/writes `localStorage` for both the theme mode and the accent. Default mode follows OS `prefers-color-scheme`; a manual toggle overrides and persists. (Stage 2: these prefs ride along when accounts/sync land.)
- **No flash of wrong theme:** an inline bootstrap script sets `data-theme`/`data-accent` from `localStorage` before first paint.
- **Controls:** theme toggle + accent picker live in the Settings panel.

## 6. Screens & components

- **App shell** — responsive navigation (Dashboard · Subscriptions · Calendar · Settings), accent-aware, works on mobile and desktop.
- **Subscriptions**
  - List: each row shows logo placeholder, name, category, computed next-charge date, cost+currency, status.
  - Add/Edit form: catalog autocomplete (selecting a service prefills name/category and stores `serviceId` + surfaces its cancel link), currency picker, cost, interval unit + count, anchor date, status, optional trial-end date, reminder config fields (`enabled` + `daysBefore`, stored now, acted on in Stage 2), notes, payment label (display-only). Validation surfaces repository/`core` errors inline.
  - Actions: delete, change status, open cancel-guide link (from catalog `cancelUrl`).
  - Empty state when no subscriptions exist.
- **Dashboard** — monthly + annualized totals (each sub normalized via `core` annualization, then aggregated into the base currency via `fx.sumInCurrency`), spend-by-category breakdown, a visible "couldn't convert: X, Y" notice when `fx` reports `missing`, and a count of active subscriptions.
- **Calendar / upcoming** — upcoming charge dates projected via `core` (clamp rule), shown as a month calendar plus an upcoming-charges list.
- **CSV export** — download all subscriptions as a CSV file (data ownership; no server).
- **Settings** — base (display) currency selector, theme toggle, accent picker.

## 7. Error handling

- Form submission catches repository/`core` validation errors and shows them inline (never silently drops input).
- FX: when `sumInCurrency` returns a non-empty `missing` list, the dashboard shows which currencies couldn't be converted rather than silently understating totals; the rate snapshot's `asOf` date is shown.
- Empty/zero states are explicit (no subs, no upcoming charges, $0 totals).
- Local-first: all features work offline; nothing blocks on network.

## 8. Testing

- **Pure logic** (formatters, selectors, dashboard total assembly, the `core` annualization) → `bun:test` unit tests, written test-first.
- **Key interactive logic** (theme switching + persistence, form validation behavior) → component tests via Testing Library + happy-dom under Bun.
- **Visual confirmation** via the `run` skill (launch the app and observe) rather than pixel-diff tests.
- Existing 92 package tests must continue to pass; new `core` annualization tests added under `packages/core`.

## 9. Decomposition (three sequential implementation plans)

Each is independently shippable/demoable and built on the prior:

- **Plan 4a — App shell, theming, data layer.** Scaffold `apps/web` (Next.js App Router + Tailwind v4 + PWA manifest); the theming system (§5) with provider + persistence + no-flash bootstrap; the `dexie-react-hooks` data layer (§3); the app shell/nav; add `annualMultiplier`/`periodsPerYear` to `@subtracker/core` (§4). Deliverable: a themable, navigable empty app wired to the store.
- **Plan 4b — Subscription management.** List view, add/edit form (catalog autocomplete, currency, interval, anchor, status, trial, reminder fields), delete, status changes, cancel-guide links, empty state. Deliverable: full local CRUD over subscriptions.
- **Plan 4c — Insights.** Dashboard (totals via annualization + fx aggregation, spend-by-category, missing-currency notice), calendar/upcoming view, CSV export, Settings (base currency). Deliverable: the complete Stage-1 MVP.

## 10. Explicitly out of scope (deferred)

- Stage 2 features: cloud sync, accounts/auth, AI smart-entry, email/web-push reminders, price-hike detection UI (the `costHistory` data exists; surfacing it is Stage 2).
- Live FX rate fetching (bundled snapshot only).
- Real service logo/icon assets (the `logo` field exists; populating it is a later content task).
- The NestJS backend (Stage 2).

---

## Acceptance (Stage-1 UI complete when)

A user can, fully offline with no account: add/edit/delete subscriptions with catalog-assisted entry; see correct next-charge dates (clamp rule), monthly/annualized multi-currency totals, and spend-by-category; view upcoming charges on a calendar; export CSV; switch light/dark and pick any of 13 accents that persist across reloads; and open a service's cancel page. All package + UI tests pass.
