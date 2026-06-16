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
