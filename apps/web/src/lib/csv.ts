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
