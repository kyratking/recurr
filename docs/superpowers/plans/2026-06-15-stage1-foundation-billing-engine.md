# Stage 1 — Foundation & Billing-Date Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up the Bun monorepo and ship a pure, fully-tested `@subtracker/core` package whose billing-date engine computes future charge dates from an anchor day + interval, with the clamp rule that makes "billed on the 31st" fool-proof.

**Architecture:** Bun workspace monorepo (`packages/*` + `apps/*`). This plan creates only the root tooling and `packages/core` — a dependency-light, I/O-free TypeScript library. Every charge date is *computed* from the original anchor date (never stored/incremented), so there is no calendar drift. Luxon handles all month math (it clamps day-of-month overflow to the last valid day).

**Tech Stack:** Bun (runtime + package manager + `bun:test`), TypeScript, Luxon.

---

## Why this decomposition

This plan is the first of four Stage-1 sub-plans (see session notes): **(1) foundation + billing engine ← this**, (2) Dexie local store + CRUD, (3) service catalog + FX module, (4) UI. Each later plan imports `@subtracker/core` from here.

## File Structure

```
subscription-tracker/
  .gitignore
  package.json            # root workspace manifest (private), Bun workspaces
  bunfig.toml             # Bun config
  tsconfig.base.json      # shared compiler options, extended by packages
  packages/
    core/
      package.json        # @subtracker/core
      tsconfig.json       # extends ../../tsconfig.base.json
      src/
        billing/
          types.ts        # IntervalUnit, BillingCycle
          validate.ts     # validateCycle()
          billing-date.ts # nthOccurrence(), nextChargeOnOrAfter(), upcomingCharges()
        index.ts          # public barrel export
      test/
        validate.test.ts
        billing-date.test.ts
```

Responsibilities are split by concern, not layer: `types.ts` (shape), `validate.ts` (input guards), `billing-date.ts` (the computation). `index.ts` is the only public surface other packages import.

---

### Task 1: Monorepo scaffold

**Files:**
- Create: `.gitignore`
- Create: `package.json`
- Create: `bunfig.toml`
- Create: `tsconfig.base.json`
- Create: `packages/core/package.json`
- Create: `packages/core/tsconfig.json`

- [ ] **Step 1: Initialize git**

Run:
```bash
git init
```
Expected: `Initialized empty Git repository in .../subscription-tracker/.git/`

(The project directory is not yet a git repo. context.md is an existing file in the directory and should be left untouched.)

- [ ] **Step 2: Create `.gitignore`**

```gitignore
node_modules/
dist/
.next/
*.tsbuildinfo
.env
.env.*
!.env.example
.DS_Store
coverage/
```

- [ ] **Step 3: Create root `package.json`**

```json
{
  "name": "subscription-tracker",
  "version": "0.0.0",
  "private": true,
  "workspaces": [
    "packages/*",
    "apps/*"
  ],
  "scripts": {
    "test": "bun test"
  }
}
```

- [ ] **Step 4: Create `bunfig.toml`**

```toml
[install]
exact = true
```

- [ ] **Step 5: Create `tsconfig.base.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "lib": ["ES2022"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "declaration": true,
    "types": ["bun-types"]
  }
}
```

- [ ] **Step 6: Create `packages/core/package.json`**

```json
{
  "name": "@subtracker/core",
  "version": "0.0.0",
  "type": "module",
  "main": "./src/index.ts",
  "module": "./src/index.ts",
  "types": "./src/index.ts",
  "exports": {
    ".": "./src/index.ts"
  },
  "dependencies": {
    "luxon": "3.5.0"
  },
  "devDependencies": {
    "@types/luxon": "3.4.2"
  }
}
```

- [ ] **Step 7: Create `packages/core/tsconfig.json`**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "rootDir": "src",
    "outDir": "dist"
  },
  "include": ["src", "test"]
}
```

- [ ] **Step 8: Install dependencies**

Run:
```bash
bun install
```
Expected: lockfile `bun.lockb` created; `luxon` and `@types/luxon` resolved under the `core` workspace; exit code 0.

- [ ] **Step 9: Add bun-types and verify the toolchain runs**

Run:
```bash
bun add -d bun-types && bun test
```
Expected: `bun add` succeeds, then `bun test` exits 0 reporting `0 tests` (no test files exist yet). This confirms the workspace + test runner are wired before any code is written.

- [ ] **Step 10: Commit**

```bash
git add .gitignore package.json bunfig.toml tsconfig.base.json packages/core/package.json packages/core/tsconfig.json bun.lockb
git commit -m "chore: scaffold bun monorepo with @subtracker/core package"
```

---

### Task 2: Domain types

**Files:**
- Create: `packages/core/src/billing/types.ts`

- [ ] **Step 1: Write the types**

There is no behavior to test here; types are exercised by the tests in Tasks 3–5.

```ts
// packages/core/src/billing/types.ts

/** The unit of a recurring billing interval. */
export type IntervalUnit = "day" | "week" | "month" | "year";

/**
 * A recurring billing cycle.
 *
 * `anchorDate` is the "ideal" billing day and is the single source of truth.
 * Concrete charge dates are always COMPUTED from it (never stored or
 * incremented) so the schedule can never drift. For an anchor on the 31st,
 * months without a 31st clamp to their last day, then snap back to 31.
 */
export interface BillingCycle {
  /** Calendar date `YYYY-MM-DD` of the first/anchor charge. No time, no timezone. */
  anchorDate: string;
  intervalUnit: IntervalUnit;
  /** How many units between charges. Positive integer (1 = every unit). */
  intervalCount: number;
}
```

- [ ] **Step 2: Commit**

```bash
git add packages/core/src/billing/types.ts
git commit -m "feat(core): add BillingCycle and IntervalUnit types"
```

---

### Task 3: Input validation

**Files:**
- Create: `packages/core/src/billing/validate.ts`
- Test: `packages/core/test/validate.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// packages/core/test/validate.test.ts
import { describe, test, expect } from "bun:test";
import { validateCycle } from "../src/billing/validate";
import type { BillingCycle } from "../src/billing/types";

const valid: BillingCycle = {
  anchorDate: "2024-01-31",
  intervalUnit: "month",
  intervalCount: 1,
};

describe("validateCycle", () => {
  test("accepts a valid cycle", () => {
    expect(() => validateCycle(valid)).not.toThrow();
  });

  test("rejects an unknown interval unit", () => {
    expect(() =>
      validateCycle({ ...valid, intervalUnit: "fortnight" as never }),
    ).toThrow(/intervalUnit/);
  });

  test("rejects a non-positive interval count", () => {
    expect(() => validateCycle({ ...valid, intervalCount: 0 })).toThrow(
      /positive integer/,
    );
  });

  test("rejects a fractional interval count", () => {
    expect(() => validateCycle({ ...valid, intervalCount: 1.5 })).toThrow(
      /positive integer/,
    );
  });

  test("rejects a malformed anchor date", () => {
    expect(() => validateCycle({ ...valid, anchorDate: "2024-13-40" })).toThrow(
      /anchorDate/,
    );
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test packages/core/test/validate.test.ts`
Expected: FAIL — cannot resolve `../src/billing/validate` (module does not exist).

- [ ] **Step 3: Write minimal implementation**

```ts
// packages/core/src/billing/validate.ts
import { DateTime } from "luxon";
import type { BillingCycle, IntervalUnit } from "./types";

const UNITS: readonly IntervalUnit[] = ["day", "week", "month", "year"];

/** Parse a `YYYY-MM-DD` calendar date in UTC. Throws on invalid input. */
export function parseAnchor(anchorDate: string): DateTime {
  const dt = DateTime.fromISO(anchorDate, { zone: "utc" });
  if (!dt.isValid) {
    throw new Error(`Invalid anchorDate: ${anchorDate}`);
  }
  return dt;
}

/** Throws if the cycle is structurally invalid. Returns void on success. */
export function validateCycle(cycle: BillingCycle): void {
  if (!UNITS.includes(cycle.intervalUnit)) {
    throw new Error(`Invalid intervalUnit: ${cycle.intervalUnit}`);
  }
  if (!Number.isInteger(cycle.intervalCount) || cycle.intervalCount < 1) {
    throw new Error(
      `intervalCount must be a positive integer, got ${cycle.intervalCount}`,
    );
  }
  parseAnchor(cycle.anchorDate);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test packages/core/test/validate.test.ts`
Expected: PASS — 5 tests pass.

- [ ] **Step 5: Commit**

```bash
git add packages/core/src/billing/validate.ts packages/core/test/validate.test.ts
git commit -m "feat(core): validate billing cycles"
```

---

### Task 4: The clamp rule — `nthOccurrence`

This is the heart of the engine. `nthOccurrence(cycle, n)` returns the n-th charge date counting from the anchor (`n = 0` is the anchor itself). For `month`/`year` it adds to the **original anchor** every time, so the clamped day-of-month never drifts.

**Files:**
- Create: `packages/core/src/billing/billing-date.ts`
- Test: `packages/core/test/billing-date.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// packages/core/test/billing-date.test.ts
import { describe, test, expect } from "bun:test";
import { nthOccurrence } from "../src/billing/billing-date";
import type { BillingCycle } from "../src/billing/types";

function occ(cycle: BillingCycle, n: number): string {
  return nthOccurrence(cycle, n);
}

describe("nthOccurrence — clamp rule", () => {
  const jan31Monthly: BillingCycle = {
    anchorDate: "2024-01-31",
    intervalUnit: "month",
    intervalCount: 1,
  };

  test("n=0 is the anchor itself", () => {
    expect(occ(jan31Monthly, 0)).toBe("2024-01-31");
  });

  test("clamps to Feb 29 in a leap year then snaps back to 31", () => {
    expect(occ(jan31Monthly, 1)).toBe("2024-02-29"); // 2024 is a leap year
    expect(occ(jan31Monthly, 2)).toBe("2024-03-31");
    expect(occ(jan31Monthly, 3)).toBe("2024-04-30");
    expect(occ(jan31Monthly, 4)).toBe("2024-05-31");
  });

  test("does not drift — never permanently stuck on the 28th/30th", () => {
    // 13 months from Jan 31 2024 -> Feb 28 2025 (non-leap), not Feb 29.
    expect(occ(jan31Monthly, 13)).toBe("2025-02-28");
    // ...and the following month snaps back to the 31st.
    expect(occ(jan31Monthly, 14)).toBe("2025-03-31");
  });

  test("quarterly (every 3 months) from the 31st", () => {
    const quarterly: BillingCycle = {
      anchorDate: "2024-01-31",
      intervalUnit: "month",
      intervalCount: 3,
    };
    expect(occ(quarterly, 1)).toBe("2024-04-30");
    expect(occ(quarterly, 2)).toBe("2024-07-31");
  });

  test("yearly on Feb 29 clamps to Feb 28 in non-leap years", () => {
    const leapYearly: BillingCycle = {
      anchorDate: "2024-02-29",
      intervalUnit: "year",
      intervalCount: 1,
    };
    expect(occ(leapYearly, 1)).toBe("2025-02-28");
    expect(occ(leapYearly, 2)).toBe("2026-02-28");
    expect(occ(leapYearly, 4)).toBe("2028-02-29"); // next leap year
  });

  test("weekly and biweekly add fixed days (no clamping)", () => {
    const weekly: BillingCycle = {
      anchorDate: "2024-01-31",
      intervalUnit: "week",
      intervalCount: 1,
    };
    expect(occ(weekly, 1)).toBe("2024-02-07");
    const biweekly: BillingCycle = { ...weekly, intervalCount: 2 };
    expect(occ(biweekly, 1)).toBe("2024-02-14");
  });

  test("daily adds fixed days", () => {
    const daily: BillingCycle = {
      anchorDate: "2024-02-28",
      intervalUnit: "day",
      intervalCount: 1,
    };
    expect(occ(daily, 1)).toBe("2024-02-29");
    expect(occ(daily, 2)).toBe("2024-03-01");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test packages/core/test/billing-date.test.ts`
Expected: FAIL — cannot resolve `../src/billing/billing-date`.

- [ ] **Step 3: Write minimal implementation**

```ts
// packages/core/src/billing/billing-date.ts
import { DateTime } from "luxon";
import type { BillingCycle } from "./types";
import { parseAnchor, validateCycle } from "./validate";

/**
 * The n-th charge date counting from the anchor (n=0 is the anchor).
 * For month/year intervals the offset is always applied to the ORIGINAL
 * anchor, so Luxon's end-of-month clamping never accumulates into drift.
 */
export function nthOccurrence(cycle: BillingCycle, n: number): string {
  validateCycle(cycle);
  const anchor = parseAnchor(cycle.anchorDate);
  const step = n * cycle.intervalCount;

  let result: DateTime;
  switch (cycle.intervalUnit) {
    case "day":
      result = anchor.plus({ days: step });
      break;
    case "week":
      result = anchor.plus({ weeks: step });
      break;
    case "month":
      result = anchor.plus({ months: step });
      break;
    case "year":
      result = anchor.plus({ years: step });
      break;
  }
  // result is always assigned: intervalUnit is exhaustively handled above.
  return result!.toISODate()!;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test packages/core/test/billing-date.test.ts`
Expected: PASS — all `nthOccurrence` tests pass.

- [ ] **Step 5: Commit**

```bash
git add packages/core/src/billing/billing-date.ts packages/core/test/billing-date.test.ts
git commit -m "feat(core): compute nth charge date with non-drifting clamp rule"
```

---

### Task 5: `nextChargeOnOrAfter` and `upcomingCharges`

Builds on `nthOccurrence`. A private helper finds the smallest `n` whose occurrence is on/after a `from` date (estimate, then correct in both directions so the result is always minimal and exact).

**Files:**
- Modify: `packages/core/src/billing/billing-date.ts`
- Test: `packages/core/test/billing-date.test.ts` (append)

- [ ] **Step 1: Write the failing tests (append to the existing test file)**

```ts
// append to packages/core/test/billing-date.test.ts
import {
  nextChargeOnOrAfter,
  upcomingCharges,
} from "../src/billing/billing-date";

describe("nextChargeOnOrAfter", () => {
  const monthly: BillingCycle = {
    anchorDate: "2024-01-31",
    intervalUnit: "month",
    intervalCount: 1,
  };

  test("returns the anchor when 'from' is before it", () => {
    expect(nextChargeOnOrAfter(monthly, "2023-12-01")).toBe("2024-01-31");
  });

  test("is inclusive — a charge date is its own next charge", () => {
    expect(nextChargeOnOrAfter(monthly, "2024-03-31")).toBe("2024-03-31");
  });

  test("returns the next charge after a mid-cycle date", () => {
    expect(nextChargeOnOrAfter(monthly, "2024-03-01")).toBe("2024-03-31");
  });

  test("works far in the future without drift", () => {
    // Many years out, the day still clamps correctly per month.
    expect(nextChargeOnOrAfter(monthly, "2030-02-15")).toBe("2030-02-28");
  });
});

describe("upcomingCharges", () => {
  const monthly: BillingCycle = {
    anchorDate: "2024-01-31",
    intervalUnit: "month",
    intervalCount: 1,
  };

  test("returns the next N charge dates starting on/after 'from'", () => {
    expect(upcomingCharges(monthly, "2024-02-01", 4)).toEqual([
      "2024-02-29",
      "2024-03-31",
      "2024-04-30",
      "2024-05-31",
    ]);
  });

  test("includes 'from' itself when it is a charge date", () => {
    expect(upcomingCharges(monthly, "2024-01-31", 2)).toEqual([
      "2024-01-31",
      "2024-02-29",
    ]);
  });

  test("rejects a non-positive count", () => {
    expect(() => upcomingCharges(monthly, "2024-02-01", 0)).toThrow(/count/);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `bun test packages/core/test/billing-date.test.ts`
Expected: FAIL — `nextChargeOnOrAfter` / `upcomingCharges` are not exported.

- [ ] **Step 3: Write minimal implementation (append to `billing-date.ts`)**

```ts
// append to packages/core/src/billing/billing-date.ts

/** Rough days-per-occurrence, used only to seed the search. */
function approxUnitDays(cycle: BillingCycle): number {
  const base =
    cycle.intervalUnit === "day"
      ? 1
      : cycle.intervalUnit === "week"
        ? 7
        : cycle.intervalUnit === "month"
          ? 30.44
          : 365.25;
  return base * cycle.intervalCount;
}

/** Smallest n such that nthOccurrence(cycle, n) is on/after `from`. */
function firstNOnOrAfter(cycle: BillingCycle, from: DateTime): number {
  const anchor = parseAnchor(cycle.anchorDate);
  const fromMs = from.toMillis();

  let n = 0;
  const diffDays = from.diff(anchor, "days").days;
  if (diffDays > 0) {
    n = Math.max(0, Math.floor(diffDays / approxUnitDays(cycle)) - 2);
  }

  const occMs = (k: number) =>
    parseAnchor(nthOccurrence(cycle, k)).toMillis();

  // Correct downward if the estimate overshot, then upward until on/after.
  while (n > 0 && occMs(n - 1) >= fromMs) n -= 1;
  while (occMs(n) < fromMs) n += 1;
  return n;
}

/** The earliest charge date on or after `from` (inclusive). */
export function nextChargeOnOrAfter(cycle: BillingCycle, from: string): string {
  validateCycle(cycle);
  const fromDT = parseAnchor(from);
  return nthOccurrence(cycle, firstNOnOrAfter(cycle, fromDT));
}

/** The next `count` charge dates starting on or after `from` (inclusive). */
export function upcomingCharges(
  cycle: BillingCycle,
  from: string,
  count: number,
): string[] {
  validateCycle(cycle);
  if (!Number.isInteger(count) || count < 1) {
    throw new Error(`count must be a positive integer, got ${count}`);
  }
  const fromDT = parseAnchor(from);
  const start = firstNOnOrAfter(cycle, fromDT);
  const out: string[] = [];
  for (let i = 0; i < count; i += 1) {
    out.push(nthOccurrence(cycle, start + i));
  }
  return out;
}
```

(`parseAnchor` is reused to parse `from` — it accepts any valid `YYYY-MM-DD` and throws on garbage, which is the behavior we want.)

- [ ] **Step 4: Run tests to verify they pass**

Run: `bun test packages/core/test/billing-date.test.ts`
Expected: PASS — all `nthOccurrence`, `nextChargeOnOrAfter`, and `upcomingCharges` tests pass.

- [ ] **Step 5: Commit**

```bash
git add packages/core/src/billing/billing-date.ts packages/core/test/billing-date.test.ts
git commit -m "feat(core): add nextChargeOnOrAfter and upcomingCharges"
```

---

### Task 6: Public barrel export

**Files:**
- Create: `packages/core/src/index.ts`
- Test: `packages/core/test/index.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// packages/core/test/index.test.ts
import { describe, test, expect } from "bun:test";
import {
  validateCycle,
  nthOccurrence,
  nextChargeOnOrAfter,
  upcomingCharges,
} from "@subtracker/core";
import type { BillingCycle, IntervalUnit } from "@subtracker/core";

describe("public API surface", () => {
  test("exports are wired through the package entry point", () => {
    const unit: IntervalUnit = "month";
    const cycle: BillingCycle = {
      anchorDate: "2024-01-31",
      intervalUnit: unit,
      intervalCount: 1,
    };
    expect(() => validateCycle(cycle)).not.toThrow();
    expect(nthOccurrence(cycle, 1)).toBe("2024-02-29");
    expect(nextChargeOnOrAfter(cycle, "2024-03-01")).toBe("2024-03-31");
    expect(upcomingCharges(cycle, "2024-02-01", 1)).toEqual(["2024-02-29"]);
  });
});
```

This test imports via the package name `@subtracker/core`, verifying the workspace self-resolves through the `exports` map in `package.json`.

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test packages/core/test/index.test.ts`
Expected: FAIL — `@subtracker/core` has no `index.ts` to resolve `.` to (or exports are missing).

- [ ] **Step 3: Write the barrel**

```ts
// packages/core/src/index.ts
export type { BillingCycle, IntervalUnit } from "./billing/types";
export { validateCycle, parseAnchor } from "./billing/validate";
export {
  nthOccurrence,
  nextChargeOnOrAfter,
  upcomingCharges,
} from "./billing/billing-date";
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test packages/core/test/index.test.ts`
Expected: PASS.

- [ ] **Step 5: Run the full suite and a type check**

Run:
```bash
bun test && bun x tsc -p packages/core/tsconfig.json --noEmit
```
Expected: all tests pass (validate + billing-date + index), and `tsc` reports no type errors.

- [ ] **Step 6: Commit**

```bash
git add packages/core/src/index.ts packages/core/test/index.test.ts
git commit -m "feat(core): expose public billing API barrel"
```

---

## Self-Review

**Spec coverage (this plan's slice of Stage 1):**
- Anchor-day + interval data model → `BillingCycle` (Task 2). ✓
- Clamp rule `min(anchorDay, daysInMonth)` via a battle-tested date lib, no drift → `nthOccurrence` + Luxon (Task 4), drift test at n=13. ✓
- Calendar dates not timestamps → all inputs/outputs are `YYYY-MM-DD` strings, parsed in UTC; no timezone applied (Tasks 2–5). ✓
- "Show the next N charges" trivial from the model → `upcomingCharges` (Task 5). ✓
- Pure, no-I/O, heavily unit-tested engine → `packages/core`, every interval type + leap-year/Feb-29/31st edge cases (Tasks 3–5). ✓
- Bun monorepo with shared packages → Task 1. ✓
- *Deferred to later Stage-1 plans (correctly out of scope here):* Dexie store, service catalog, FX, UI, CSV, and `costHistory`/price-hike (a Stage 2 concern).

**Placeholder scan:** No TBD/TODO/"handle edge cases" — every code step contains complete code; every run step states the exact command and expected result.

**Type consistency:** `BillingCycle` / `IntervalUnit` names match across Tasks 2–6. Function names are stable everywhere: `validateCycle`, `parseAnchor`, `nthOccurrence`, `nextChargeOnOrAfter`, `upcomingCharges`. `nthOccurrence` returns a `string` (used as such by `firstNOnOrAfter`/`upcomingCharges`, which re-parse via `parseAnchor`). Inclusive semantics ("on or after") are consistent between the helper, both public functions, and their tests.
