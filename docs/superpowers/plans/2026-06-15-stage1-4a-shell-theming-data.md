# Stage 1 · Plan 4a — App Shell, Theming & Data Layer

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up the `apps/web` Recurr PWA (Next.js App Router + Tailwind v4) wired to the local store, with a first-class theming system (light/dark + 13 selectable accents, persisted, no-flash) and a `dexie-react-hooks` data layer — plus the `@subtracker/core` annualization helper the dashboard will need.

**Architecture:** A new Bun-workspace app `apps/web`, pure client-side/local-first. It transpiles the raw-TS workspace packages (`@subtracker/*`) via Next's `transpilePackages`. Dexie is browser-only, so all store access lives in client components behind a singleton. Theming is CSS custom properties keyed off `data-theme`/`data-accent` on `<html>`, managed by a `ThemeProvider` persisting to `localStorage`.

**Tech Stack (verified versions 2026-06-15):** Next 16.2.9, React 19.2.7 / react-dom 19.2.7, dexie ^4.0.8 (+ dexie-react-hooks 4.4.0), Tailwind CSS 4.3.1 (+ @tailwindcss/postcss), TypeScript. Tests: `bun:test` + happy-dom 20.10.3 (`@happy-dom/global-registrator`) + @testing-library/react 16.3.2 / @testing-library/dom 10.4.1.

**Spec:** `docs/superpowers/specs/2026-06-15-recurr-stage1-ui-design.md`.

---

## Toolchain-risk note (read first)

This plan introduces Next.js + Tailwind v4 + React testing under Bun for the first time. **Tasks 1–3 are de-risking tasks:** they run the real tooling and must REPORT the actual working configuration and any deviations from the snippets below (the snippets are the intended shape, not a guarantee of generated boilerplate). The gate for those tasks is "the build/test actually passes," not "the files match verbatim." Tasks 4–8 build on the proven base with exact code. Run all commands from the repo root unless stated. Existing 92 package tests must keep passing throughout.

## File Structure (added by this plan)

```
apps/web/
  package.json
  next.config.ts            # transpilePackages for @subtracker/*
  postcss.config.mjs        # @tailwindcss/postcss
  tsconfig.json
  bunfig.toml               # test preload for happy-dom (this app only)
  test/
    happydom.ts             # GlobalRegistrator.register()
    smoke.test.tsx          # proves RTL + happy-dom render under Bun
  src/
    app/
      layout.tsx            # root layout; theme bootstrap; providers
      page.tsx              # placeholder home (replaced in 4b/4c)
      globals.css           # Tailwind import + theme CSS variables
    theme/
      accents.ts            # the 13 accents (light/dark shade pairs) + types
      theme-script.ts       # inline no-flash bootstrap string
      theme-provider.tsx    # ThemeProvider + useTheme()
    data/
      db.ts                 # client-only SubTrackerDB + repository singleton
      hooks.ts              # useSubscriptions / useSubscription (useLiveQuery)
    components/
      app-shell.tsx         # nav shell
packages/core/src/billing/
  annual.ts                 # periodsPerYear / annualMultiplier (NEW)
```

---

### Task 1: Scaffold `apps/web` (Next 16 + Tailwind v4 + workspace transpile)

**De-risking task.** Create a minimal Next App-Router app that builds under Bun and is configured to transpile the workspace TS packages. Prefer authoring files directly over `create-next-app` (which is monorepo-unfriendly); use the snippets as the target and adjust to what Next 16 actually requires, with a green build as the gate.

**Files:** `apps/web/package.json`, `apps/web/next.config.ts`, `apps/web/postcss.config.mjs`, `apps/web/tsconfig.json`, `apps/web/src/app/layout.tsx`, `apps/web/src/app/page.tsx`, `apps/web/src/app/globals.css`

- [ ] **Step 1: `apps/web/package.json`**

```json
{
  "name": "@subtracker/web",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start"
  },
  "dependencies": {
    "@subtracker/core": "workspace:*",
    "@subtracker/store": "workspace:*",
    "@subtracker/catalog": "workspace:*",
    "@subtracker/fx": "workspace:*",
    "dexie": "^4.0.8",
    "dexie-react-hooks": "^4.4.0",
    "next": "^16.2.9",
    "react": "^19.2.7",
    "react-dom": "^19.2.7"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4.3.1",
    "tailwindcss": "^4.3.1",
    "@types/node": "^22",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "typescript": "^5"
  }
}
```

- [ ] **Step 2: `apps/web/next.config.ts`** — transpile the raw-TS workspace packages.

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@subtracker/core",
    "@subtracker/store",
    "@subtracker/catalog",
    "@subtracker/fx",
  ],
};

export default nextConfig;
```

- [ ] **Step 3: `apps/web/postcss.config.mjs`**

```js
const config = {
  plugins: ["@tailwindcss/postcss"],
};
export default config;
```

- [ ] **Step 4: `apps/web/tsconfig.json`** (Next-style; standalone, does NOT extend the base because Next needs its own settings)

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "ES2022"],
    "jsx": "preserve",
    "module": "esnext",
    "moduleResolution": "bundler",
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "incremental": true,
    "skipLibCheck": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

- [ ] **Step 5: `apps/web/src/app/globals.css`** (minimal for now; theme variables come in Task 5)

```css
@import "tailwindcss";
```

- [ ] **Step 6: `apps/web/src/app/layout.tsx`**

```tsx
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Recurr",
  description: "Track your subscriptions, locally and privately.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

- [ ] **Step 7: `apps/web/src/app/page.tsx`**

```tsx
export default function Home() {
  return <main className="p-8 text-2xl font-semibold">Recurr</main>;
}
```

- [ ] **Step 8: Install + build**

Run: `bun install` then `cd apps/web && bun run build`
Expected: install succeeds (workspace packages linked); `next build` completes with no errors and compiles the `@subtracker/*` packages via `transpilePackages`. If Next 16 requires a slightly different config key/file name, adapt and note it.

- [ ] **Step 9: Confirm existing tests still pass**

Run (repo root): `bun test`
Expected: still 92 pass (the new app has no tests yet; ensure the root test run is unaffected).

- [ ] **Step 10: Commit**

```bash
git add apps/web bun.lock
git commit -m "feat(web): scaffold Recurr Next.js app with workspace transpile"
```

**Report:** the exact Next version installed, whether `next.config.ts` (vs `.mjs`/`.js`) was used, any generated files added (e.g. `next-env.d.ts`), and confirmation `bun run build` is green.

---

### Task 2: Client-only store singleton + workspace-import smoke

**De-risking task.** Prove a workspace package works inside a Next client component and that Dexie initializes only in the browser (never during SSR/build).

**Files:** `apps/web/src/data/db.ts`, `apps/web/src/app/page.tsx` (temporarily extend)

- [ ] **Step 1: `apps/web/src/data/db.ts`** — a browser-only singleton.

```ts
// apps/web/src/data/db.ts
"use client";
import { SubTrackerDB, SubscriptionRepository } from "@subtracker/store";

let _db: SubTrackerDB | undefined;
let _repo: SubscriptionRepository | undefined;

/** The singleton IndexedDB instance. Only call in the browser (client components). */
export function getDb(): SubTrackerDB {
  if (typeof window === "undefined") {
    throw new Error("getDb() must only be called in the browser");
  }
  if (!_db) {
    _db = new SubTrackerDB("recurr");
  }
  return _db;
}

/** The singleton repository over the local store. Browser-only. */
export function getRepo(): SubscriptionRepository {
  if (!_repo) {
    _repo = new SubscriptionRepository(getDb());
  }
  return _repo;
}
```

- [ ] **Step 2: Temporarily prove an import renders.** Replace `apps/web/src/app/page.tsx` with a client component that calls a pure workspace function (no Dexie needed at render, so it is SSR-safe) to confirm transpilation + import resolution end-to-end:

```tsx
"use client";
import { nextChargeOnOrAfter } from "@subtracker/core";

export default function Home() {
  const next = nextChargeOnOrAfter(
    { anchorDate: "2024-01-31", intervalUnit: "month", intervalCount: 1 },
    "2024-03-01",
  );
  return (
    <main className="p-8">
      <h1 className="text-2xl font-semibold">Recurr</h1>
      <p>Next charge demo: {next}</p>
    </main>
  );
}
```

- [ ] **Step 3: Build + dev-server smoke**

Run: `cd apps/web && bun run build`
Expected: green. The page imports `@subtracker/core` and renders `2024-03-31`. (Dexie singleton in `db.ts` is not exercised at build time — it is guarded by the `window` check; importing the module must not crash the build.)

Optionally start `bun run dev` and confirm the page loads, then stop it. If the build is green, that is sufficient gate.

- [ ] **Step 4: Confirm full test suite still green**

Run (repo root): `bun test` → 92 pass.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/data/db.ts apps/web/src/app/page.tsx
git commit -m "feat(web): client-only store singleton + workspace import smoke"
```

**Report:** confirm the build is green with the `@subtracker/core` import, and that importing `db.ts` (with the Dexie subclass) does not break SSR/build.

---

### Task 3: Component-test harness (happy-dom + Testing Library under Bun)

**De-risking task.** Establish React component testing under `bun:test`. Use a per-app test preload that registers happy-dom globals.

**Files:** `apps/web/bunfig.toml`, `apps/web/test/happydom.ts`, `apps/web/test/smoke.test.tsx`, and add `@happy-dom/global-registrator`, `@testing-library/react`, `@testing-library/dom` to `apps/web/package.json` devDependencies.

- [ ] **Step 1: Install test deps**

Run: `cd apps/web && bun add -d @happy-dom/global-registrator @testing-library/react @testing-library/dom`
(Use versions resolving to happy-dom 20.x, RTL 16.x, dom 10.x.)

- [ ] **Step 2: `apps/web/test/happydom.ts`**

```ts
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register();
```

- [ ] **Step 3: `apps/web/bunfig.toml`** — preload happy-dom for this app's tests.

```toml
[test]
preload = ["./test/happydom.ts"]
```

- [ ] **Step 4: `apps/web/test/smoke.test.tsx`**

```tsx
import { describe, test, expect, afterEach } from "bun:test";
import { render, screen, cleanup } from "@testing-library/react";

afterEach(cleanup);

function Hello({ name }: { name: string }) {
  return <h1>Hello {name}</h1>;
}

describe("component-test harness", () => {
  test("renders a React component into happy-dom", () => {
    render(<Hello name="Recurr" />);
    expect(screen.getByText("Hello Recurr")).toBeDefined();
  });
});
```

- [ ] **Step 5: Run the component test FROM THE APP DIR** (so the app's bunfig preload applies)

Run: `cd apps/web && bun test test/smoke.test.tsx`
Expected: PASS — 1 test. If happy-dom globals are missing, confirm the preload path and that `bun test` is run from `apps/web`. If the registrator API differs in the installed version, adapt and report.

- [ ] **Step 6: Confirm root suite unaffected**

Run (repo root): `bun test`
Expected: 92 pass. (Root `bunfig.toml` preload loads fake-indexeddb; the app's React tests run from `apps/web` with the app preload. Note in the report whether root `bun test` also picks up `apps/web` tests and whether that causes any issue — if it does, document running app tests via `cd apps/web && bun test`.)

- [ ] **Step 7: Commit**

```bash
git add apps/web/bunfig.toml apps/web/test/happydom.ts apps/web/test/smoke.test.tsx apps/web/package.json bun.lock
git commit -m "test(web): component-test harness with happy-dom + Testing Library"
```

**Report:** the installed versions, the exact command that runs app component tests, and how app tests relate to the root `bun test` run.

---

### Task 4: `@subtracker/core` annualization helpers (pure, TDD)

Add frequency math so the dashboard can normalize any cycle to annual/monthly. Pure, no I/O — lives with the billing engine.

**Files:** Create `packages/core/src/billing/annual.ts`; Test `packages/core/test/annual.test.ts`; Modify `packages/core/src/index.ts`.

- [ ] **Step 1: Write the failing test** `packages/core/test/annual.test.ts`

```ts
import { describe, test, expect } from "bun:test";
import { periodsPerYear, annualMultiplier } from "../src/billing/annual";
import type { BillingCycle } from "../src/billing/types";

const cycle = (
  unit: BillingCycle["intervalUnit"],
  count: number,
): BillingCycle => ({ anchorDate: "2024-01-01", intervalUnit: unit, intervalCount: count });

describe("periodsPerYear", () => {
  test("monthly", () => {
    expect(periodsPerYear(cycle("month", 1))).toBeCloseTo(12, 10);
  });
  test("yearly", () => {
    expect(periodsPerYear(cycle("year", 1))).toBeCloseTo(1, 10);
  });
  test("quarterly (every 3 months)", () => {
    expect(periodsPerYear(cycle("month", 3))).toBeCloseTo(4, 10);
  });
  test("weekly", () => {
    expect(periodsPerYear(cycle("week", 1))).toBeCloseTo(365.2425 / 7, 10);
  });
  test("biweekly", () => {
    expect(periodsPerYear(cycle("week", 2))).toBeCloseTo(365.2425 / 14, 10);
  });
  test("daily", () => {
    expect(periodsPerYear(cycle("day", 1))).toBeCloseTo(365.2425, 10);
  });
  test("validates the cycle (rejects intervalCount 0)", () => {
    expect(() => periodsPerYear(cycle("month", 0))).toThrow(/positive integer/);
  });
});

describe("annualMultiplier", () => {
  test("equals periodsPerYear (annual cost = cost * multiplier)", () => {
    const c = cycle("month", 1);
    expect(annualMultiplier(c)).toBe(periodsPerYear(c));
  });
});
```

- [ ] **Step 2: Run, confirm FAIL**

Run: `bun test packages/core/test/annual.test.ts`
Expected: FAIL — cannot resolve `../src/billing/annual`.

- [ ] **Step 3: Write `packages/core/src/billing/annual.ts`**

```ts
// packages/core/src/billing/annual.ts
import type { BillingCycle } from "./types";
import { validateCycle } from "./validate";

/** Average days per year (Gregorian), matching the day/week period math. */
const DAYS_PER_YEAR = 365.2425;

/**
 * How many charges occur per year for a cycle. Pure frequency math derived
 * from {intervalUnit, intervalCount}; no money, no dates beyond validation.
 * day/week use the average-Gregorian-year constant; month/year are exact.
 */
export function periodsPerYear(cycle: BillingCycle): number {
  validateCycle(cycle);
  switch (cycle.intervalUnit) {
    case "day":
      return DAYS_PER_YEAR / cycle.intervalCount;
    case "week":
      return DAYS_PER_YEAR / (7 * cycle.intervalCount);
    case "month":
      return 12 / cycle.intervalCount;
    case "year":
      return 1 / cycle.intervalCount;
  }
}

/** Multiply a per-charge cost by this to get the annualized cost. */
export function annualMultiplier(cycle: BillingCycle): number {
  return periodsPerYear(cycle);
}
```

- [ ] **Step 4: Run, confirm PASS**

Run: `bun test packages/core/test/annual.test.ts`
Expected: PASS — all tests.

- [ ] **Step 5: Export from the barrel** — add to `packages/core/src/index.ts`:

```ts
export { periodsPerYear, annualMultiplier } from "./billing/annual";
```

- [ ] **Step 6: Verify barrel + types**

Run: `bun test && bun x tsc -p packages/core/tsconfig.json`
Expected: full suite passes (now includes annual tests); no tsc error lines.

- [ ] **Step 7: Commit**

```bash
git add packages/core/src/billing/annual.ts packages/core/test/annual.test.ts packages/core/src/index.ts
git commit -m "feat(core): periodsPerYear and annualMultiplier frequency math"
```

---

### Task 5: Theme tokens (CSS variables for light/dark + 13 accents)

Define the design tokens. `accents.ts` is the single source of truth for the 13 accent shade-pairs; `globals.css` wires neutral surfaces per mode and the accent variable.

**Files:** Create `apps/web/src/theme/accents.ts`; Modify `apps/web/src/app/globals.css`; Test `apps/web/test/accents.test.ts`.

- [ ] **Step 1: Write the failing test** `apps/web/test/accents.test.ts`

```ts
import { describe, test, expect } from "bun:test";
import { ACCENTS, ACCENT_IDS, DEFAULT_ACCENT, isAccentId } from "../src/theme/accents";

describe("accents", () => {
  test("there are 13 accents and violet is the default", () => {
    expect(ACCENT_IDS).toHaveLength(13);
    expect(DEFAULT_ACCENT).toBe("violet");
    expect(ACCENT_IDS).toContain("violet");
  });

  test("every accent has a light and dark hex shade", () => {
    for (const id of ACCENT_IDS) {
      const a = ACCENTS[id];
      expect(a.light).toMatch(/^#[0-9a-f]{6}$/i);
      expect(a.dark).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  test("isAccentId narrows known ids and rejects others", () => {
    expect(isAccentId("violet")).toBe(true);
    expect(isAccentId("not-a-color")).toBe(false);
  });
});
```

- [ ] **Step 2: Run, confirm FAIL** (from app dir): `cd apps/web && bun test test/accents.test.ts` — cannot resolve `../src/theme/accents`.

- [ ] **Step 3: Write `apps/web/src/theme/accents.ts`**

```ts
// apps/web/src/theme/accents.ts

/** An accent with a dedicated shade for each mode so contrast holds in both. */
export interface Accent {
  light: string;
  dark: string;
}

export const ACCENTS = {
  violet: { light: "#7c3aed", dark: "#a78bfa" },
  indigo: { light: "#4f46e5", dark: "#818cf8" },
  blue: { light: "#2563eb", dark: "#60a5fa" },
  cyan: { light: "#0e7490", dark: "#22d3ee" },
  teal: { light: "#0d9488", dark: "#2dd4bf" },
  emerald: { light: "#059669", dark: "#34d399" },
  lime: { light: "#4d7c0f", dark: "#a3e635" },
  amber: { light: "#b45309", dark: "#fbbf24" },
  orange: { light: "#ea580c", dark: "#fb923c" },
  rose: { light: "#e11d48", dark: "#fb7185" },
  pink: { light: "#db2777", dark: "#f472b6" },
  fuchsia: { light: "#c026d3", dark: "#e879f9" },
  slate: { light: "#475569", dark: "#94a3b8" },
} as const satisfies Record<string, Accent>;

export type AccentId = keyof typeof ACCENTS;

export const ACCENT_IDS = Object.keys(ACCENTS) as AccentId[];

export const DEFAULT_ACCENT: AccentId = "violet";

export type ThemeMode = "light" | "dark";

export function isAccentId(value: string): value is AccentId {
  return value in ACCENTS;
}
```

- [ ] **Step 4: Wire `apps/web/src/app/globals.css`** — neutral surfaces per mode + the accent variable, consumed by Tailwind v4. Adapt to Tailwind 4.3 syntax if needed; the gate is that the build succeeds and `--color-accent` resolves.

```css
@import "tailwindcss";

:root {
  --bg: #ffffff;
  --surface: #f4f4f5;
  --text: #18181b;
  --muted: #71717a;
  --border: #e4e4e7;
  /* default accent (violet, light shade); ThemeProvider overrides at runtime */
  --color-accent: #7c3aed;
}

[data-theme="dark"] {
  --bg: #0f172a;
  --surface: #1e293b;
  --text: #e2e8f0;
  --muted: #94a3b8;
  --border: #334155;
  --color-accent: #a78bfa;
}

@theme inline {
  --color-bg: var(--bg);
  --color-surface: var(--surface);
  --color-text: var(--text);
  --color-muted: var(--muted);
  --color-border: var(--border);
  --color-accent: var(--color-accent);
}

body {
  background: var(--bg);
  color: var(--text);
}
```

- [ ] **Step 5: Run accents test + app build**

Run: `cd apps/web && bun test test/accents.test.ts && bun run build`
Expected: accents test passes; build green (Tailwind compiles the theme).

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/theme/accents.ts apps/web/src/app/globals.css apps/web/test/accents.test.ts
git commit -m "feat(web): theme tokens — light/dark surfaces + 13 accents"
```

---

### Task 6: ThemeProvider, persistence & no-flash bootstrap

Runtime theming: read/write `localStorage`, default to OS preference, set `data-theme`/`data-accent` and the `--color-accent` variable, and inject a pre-paint script so there is no flash of the wrong theme.

**Files:** Create `apps/web/src/theme/theme-script.ts`, `apps/web/src/theme/theme-provider.tsx`; Modify `apps/web/src/app/layout.tsx`; Test `apps/web/test/theme-provider.test.tsx`.

- [ ] **Step 1: Write the failing test** `apps/web/test/theme-provider.test.tsx`

```tsx
import { describe, test, expect, afterEach, beforeEach } from "bun:test";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { ThemeProvider, useTheme } from "../src/theme/theme-provider";

afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.removeAttribute("data-accent");
});

function Controls() {
  const { mode, accent, toggleMode, setAccent } = useTheme();
  return (
    <div>
      <span data-testid="mode">{mode}</span>
      <span data-testid="accent">{accent}</span>
      <button onClick={toggleMode}>toggle</button>
      <button onClick={() => setAccent("emerald")}>emerald</button>
    </div>
  );
}

describe("ThemeProvider", () => {
  test("defaults to violet accent and applies attributes to <html>", () => {
    render(
      <ThemeProvider>
        <Controls />
      </ThemeProvider>,
    );
    expect(screen.getByTestId("accent").textContent).toBe("violet");
    expect(document.documentElement.getAttribute("data-accent")).toBe("violet");
  });

  test("toggleMode flips the mode, updates <html> and persists", () => {
    render(
      <ThemeProvider>
        <Controls />
      </ThemeProvider>,
    );
    const before = screen.getByTestId("mode").textContent;
    fireEvent.click(screen.getByText("toggle"));
    const after = screen.getByTestId("mode").textContent;
    expect(after).not.toBe(before);
    expect(document.documentElement.getAttribute("data-theme")).toBe(after);
    expect(localStorage.getItem("recurr.theme")).toBe(after);
  });

  test("setAccent updates context, <html>, the CSS var, and persists", () => {
    render(
      <ThemeProvider>
        <Controls />
      </ThemeProvider>,
    );
    fireEvent.click(screen.getByText("emerald"));
    expect(screen.getByTestId("accent").textContent).toBe("emerald");
    expect(document.documentElement.getAttribute("data-accent")).toBe("emerald");
    expect(localStorage.getItem("recurr.accent")).toBe("emerald");
    expect(
      document.documentElement.style.getPropertyValue("--color-accent"),
    ).not.toBe("");
  });
});
```

- [ ] **Step 2: Run, confirm FAIL** (app dir): `cd apps/web && bun test test/theme-provider.test.tsx`.

- [ ] **Step 3: `apps/web/src/theme/theme-script.ts`** — string injected before paint.

```ts
// apps/web/src/theme/theme-script.ts
// Runs before React hydration to set theme attributes from localStorage,
// preventing a flash of the wrong theme. Keep it dependency-free and tiny.
export const THEME_BOOTSTRAP = `
(function () {
  try {
    var m = localStorage.getItem("recurr.theme");
    if (m !== "light" && m !== "dark") {
      m = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    var a = localStorage.getItem("recurr.accent") || "violet";
    var el = document.documentElement;
    el.setAttribute("data-theme", m);
    el.setAttribute("data-accent", a);
  } catch (e) {}
})();
`;
```

- [ ] **Step 4: `apps/web/src/theme/theme-provider.tsx`**

```tsx
"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import {
  ACCENTS,
  DEFAULT_ACCENT,
  isAccentId,
  type AccentId,
  type ThemeMode,
} from "./accents";

interface ThemeContextValue {
  mode: ThemeMode;
  accent: AccentId;
  toggleMode: () => void;
  setAccent: (id: AccentId) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function initialMode(): ThemeMode {
  if (typeof window === "undefined") return "light";
  const stored = localStorage.getItem("recurr.theme");
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function initialAccent(): AccentId {
  if (typeof window === "undefined") return DEFAULT_ACCENT;
  const stored = localStorage.getItem("recurr.accent");
  return stored && isAccentId(stored) ? stored : DEFAULT_ACCENT;
}

function apply(mode: ThemeMode, accent: AccentId): void {
  const el = document.documentElement;
  el.setAttribute("data-theme", mode);
  el.setAttribute("data-accent", accent);
  el.style.setProperty("--color-accent", ACCENTS[accent][mode]);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>(initialMode);
  const [accent, setAccentState] = useState<AccentId>(initialAccent);

  useEffect(() => {
    apply(mode, accent);
  }, [mode, accent]);

  const toggleMode = useCallback(() => {
    setMode((m) => {
      const next = m === "dark" ? "light" : "dark";
      localStorage.setItem("recurr.theme", next);
      return next;
    });
  }, []);

  const setAccent = useCallback((id: AccentId) => {
    localStorage.setItem("recurr.accent", id);
    setAccentState(id);
  }, []);

  return (
    <ThemeContext.Provider value={{ mode, accent, toggleMode, setAccent }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
```

- [ ] **Step 5: Wire layout** — update `apps/web/src/app/layout.tsx` to inject the bootstrap script and wrap children in `ThemeProvider`:

```tsx
import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/theme/theme-provider";
import { THEME_BOOTSTRAP } from "@/theme/theme-script";

export const metadata: Metadata = {
  title: "Recurr",
  description: "Track your subscriptions, locally and privately.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
```

- [ ] **Step 6: Run tests + build**

Run: `cd apps/web && bun test test/theme-provider.test.tsx && bun run build`
Expected: 3 provider tests pass; build green.

- [ ] **Step 7: Commit**

```bash
git add apps/web/src/theme/theme-script.ts apps/web/src/theme/theme-provider.tsx apps/web/src/app/layout.tsx apps/web/test/theme-provider.test.tsx
git commit -m "feat(web): ThemeProvider with persistence and no-flash bootstrap"
```

---

### Task 7: Data layer — `useLiveQuery` hooks

Reactive reads over the repository's underlying table; writes still go through the repository (4b uses them).

**Files:** Create `apps/web/src/data/hooks.ts`; Test `apps/web/test/hooks.test.tsx`.

- [ ] **Step 1: Write the failing test** `apps/web/test/hooks.test.tsx`

```tsx
import { describe, test, expect, afterEach } from "bun:test";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import { useSubscriptions } from "../src/data/hooks";
import { getRepo } from "../src/data/db";

afterEach(cleanup);

function List() {
  const subs = useSubscriptions();
  return (
    <ul>
      {(subs ?? []).map((s) => (
        <li key={s.id}>{s.name}</li>
      ))}
    </ul>
  );
}

describe("useSubscriptions", () => {
  test("reactively reflects repository writes", async () => {
    render(<List />);
    await getRepo().create({
      name: "Netflix",
      cost: 15.49,
      currency: "USD",
      intervalUnit: "month",
      intervalCount: 1,
      anchorDate: "2024-01-31",
      category: "Streaming",
    });
    await waitFor(() => {
      expect(screen.getByText("Netflix")).toBeDefined();
    });
  });
});
```

This test exercises the full loop: a `useLiveQuery` hook re-rendering when a repository `create` writes to IndexedDB. It relies on happy-dom (app preload) AND IndexedDB. happy-dom does not provide IndexedDB, so this test file must ALSO load fake-indexeddb. Add at the very top of the test file, before other imports:

```tsx
import "fake-indexeddb/auto";
```
(Confirm `fake-indexeddb` is resolvable from `apps/web`; it is a workspace dependency of `@subtracker/store`. If Bun cannot resolve it from the app, add it to `apps/web` devDependencies via `bun add -d fake-indexeddb` and note it.)

- [ ] **Step 2: Run, confirm FAIL** (app dir): `cd apps/web && bun test test/hooks.test.tsx` — cannot resolve `../src/data/hooks`.

- [ ] **Step 3: Write `apps/web/src/data/hooks.ts`**

```ts
// apps/web/src/data/hooks.ts
"use client";
import { useLiveQuery } from "dexie-react-hooks";
import type { Subscription } from "@subtracker/store";
import { getDb } from "./db";

/** Live list of all subscriptions; undefined until the first query resolves. */
export function useSubscriptions(): Subscription[] | undefined {
  return useLiveQuery(() => getDb().subscriptions.toArray());
}

/** Live single subscription by id; undefined while loading or if absent. */
export function useSubscription(id: string): Subscription | undefined {
  return useLiveQuery(() => getDb().subscriptions.get(id), [id]);
}
```

- [ ] **Step 4: Run, confirm PASS** (app dir): `cd apps/web && bun test test/hooks.test.tsx`
Expected: PASS. If `useLiveQuery` does not re-render under happy-dom + fake-indexeddb, report the behavior (this is the one integration point most likely to need adjustment); do not weaken the assertion without reporting.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/data/hooks.ts apps/web/test/hooks.test.tsx apps/web/package.json bun.lock
git commit -m "feat(web): dexie-react-hooks data layer (useSubscriptions/useSubscription)"
```

---

### Task 8: App shell + Settings (theme toggle + accent picker) + wire-up

Tie it together: a navigation shell and a Settings panel exposing the theme toggle and accent picker, so the theming system is usable end-to-end. Visual confirmation via the `run` skill.

**Files:** Create `apps/web/src/components/app-shell.tsx`, `apps/web/src/app/settings/page.tsx`; Modify `apps/web/src/app/layout.tsx` (wrap children in the shell), `apps/web/src/app/page.tsx` (clean placeholder dashboard).

- [ ] **Step 1: `apps/web/src/components/app-shell.tsx`**

```tsx
"use client";
import Link from "next/link";

const NAV = [
  { href: "/", label: "Dashboard" },
  { href: "/subscriptions", label: "Subscriptions" },
  { href: "/calendar", label: "Calendar" },
  { href: "/settings", label: "Settings" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen md:flex">
      <aside className="border-b border-[var(--color-border)] md:w-56 md:border-r md:border-b-0">
        <div className="p-4 text-xl font-bold text-[var(--color-accent)]">
          Recurr
        </div>
        <nav className="flex gap-1 px-2 pb-2 md:flex-col">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm text-[var(--color-text)] hover:bg-[var(--color-surface)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
```

- [ ] **Step 2: `apps/web/src/app/settings/page.tsx`** — theme controls.

```tsx
"use client";
import { useTheme } from "@/theme/theme-provider";
import { ACCENT_IDS, ACCENTS } from "@/theme/accents";

export default function SettingsPage() {
  const { mode, accent, toggleMode, setAccent } = useTheme();
  return (
    <div className="max-w-md">
      <h1 className="mb-6 text-2xl font-semibold">Settings</h1>

      <section className="mb-8">
        <h2 className="mb-2 text-sm font-medium text-[var(--color-muted)]">
          Appearance
        </h2>
        <button
          onClick={toggleMode}
          className="rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm"
        >
          {mode === "dark" ? "Switch to light" : "Switch to dark"}
        </button>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-medium text-[var(--color-muted)]">
          Accent
        </h2>
        <div className="flex flex-wrap gap-2">
          {ACCENT_IDS.map((id) => (
            <button
              key={id}
              aria-label={id}
              aria-pressed={id === accent}
              onClick={() => setAccent(id)}
              className="h-8 w-8 rounded-full"
              style={{
                background: ACCENTS[id][mode],
                outline: id === accent ? "2px solid var(--color-text)" : "none",
                outlineOffset: "2px",
              }}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
```

- [ ] **Step 3: Wrap children in the shell** — update `layout.tsx` so `<ThemeProvider>` wraps `<AppShell>` wraps `children`:

```tsx
import { AppShell } from "@/components/app-shell";
// ...inside <body>:
//   <ThemeProvider><AppShell>{children}</AppShell></ThemeProvider>
```
(Apply this edit to the existing layout from Task 6, keeping the bootstrap script.)

- [ ] **Step 4: Clean placeholder home** — set `apps/web/src/app/page.tsx` back to a simple client dashboard placeholder (removes the Task 2 demo):

```tsx
export default function Home() {
  return (
    <div>
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="mt-2 text-[var(--color-muted)]">
        Your subscriptions overview will live here.
      </p>
    </div>
  );
}
```

- [ ] **Step 5: Build + full test run**

Run: `cd apps/web && bun run build` then (repo root) `bun test`
Expected: build green; all tests pass (root packages + app component tests as established in Task 3's report).

- [ ] **Step 6: Visual verification** — use the `run` skill (or `cd apps/web && bun run dev`) to launch the app. Confirm: the shell + nav render; Settings toggles light/dark; clicking each accent swatch recolors the "Recurr" wordmark and persists across a reload. Capture/report the result.

- [ ] **Step 7: Commit**

```bash
git add apps/web/src/components/app-shell.tsx apps/web/src/app/settings/page.tsx apps/web/src/app/layout.tsx apps/web/src/app/page.tsx
git commit -m "feat(web): app shell + settings with theme toggle and accent picker"
```

---

## Self-Review

**Spec coverage (Plan 4a slice):**
- `apps/web` Next App-Router PWA scaffold composing the packages → Tasks 1–2. ✓ (PWA manifest/service worker is light in 4a — title/metadata set; full manifest can land with 4c polish. Noted.)
- Theming system: CSS vars, `data-theme`/`data-accent`, 13 accents with light/dark pairs, localStorage persistence, OS default, no-flash bootstrap, toggle + accent picker → Tasks 5, 6, 8. ✓
- `dexie-react-hooks` data layer over the repository (reads reactive, writes via repo) → Tasks 2, 7. ✓
- `@subtracker/core` annualization (`periodsPerYear`/`annualMultiplier`) → Task 4. ✓
- App shell/nav → Task 8. ✓
- Testing: pure unit (annual, accents) + component tests (theme, hooks) under Bun + visual via run → Tasks 3–8. ✓
- *Deferred to 4b/4c (correctly):* subscription list/forms, dashboard totals, calendar, CSV, base-currency setting, full PWA manifest/offline.

**Placeholder scan:** No TBD/TODO. Tasks 1–3 intentionally instruct "adapt to real tooling + report" for framework setup whose generated specifics can't be guaranteed in advance — the build/test is the gate, which is a concrete acceptance criterion, not a placeholder.

**Consistency:** `getDb`/`getRepo` (data/db.ts) used by hooks (Task 7) and the hooks test. `ACCENTS`/`ACCENT_IDS`/`DEFAULT_ACCENT`/`isAccentId`/`AccentId`/`ThemeMode` defined in accents.ts (Task 5) and consumed by theme-provider (Task 6) and settings (Task 8). `localStorage` keys `recurr.theme`/`recurr.accent` match across theme-script, theme-provider, and tests. `--color-accent` set both in CSS defaults (Task 5) and at runtime by `apply()` (Task 6). `useTheme` shape `{mode, accent, toggleMode, setAccent}` is identical in provider, tests, and settings. The core barrel export (Task 4) matches the import used by the Task 2 smoke and later plans.
