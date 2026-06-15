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
 * with a spend-by-category breakdown. Only "active" subs count toward spend.
 * Currencies the rate table cannot convert are excluded and reported in `missing`.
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
