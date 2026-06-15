"use client";
import { DEFAULT_RATES } from "@subtracker/fx";
import { useSubscriptions } from "@/data/hooks";
import { useBaseCurrency } from "@/data/use-base-currency";
import { computeDashboard } from "@/lib/dashboard";
import { formatMoney } from "@/lib/format";
import { CsvExportButton } from "@/components/csv-export-button";

export default function Home() {
  const subs = useSubscriptions();
  const [base] = useBaseCurrency();

  if (subs === undefined) {
    return <p className="text-[var(--color-muted)]">Loading…</p>;
  }

  const d = computeDashboard(subs, base, DEFAULT_RATES);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <CsvExportButton subscriptions={subs} />
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--color-border)] p-4">
          <div className="text-xs uppercase tracking-wide text-[var(--color-muted)]">
            Monthly
          </div>
          <div className="mt-1 text-3xl font-bold text-[var(--color-accent)]">
            {formatMoney(d.monthly, base)}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] p-4">
          <div className="text-xs uppercase tracking-wide text-[var(--color-muted)]">
            Annual
          </div>
          <div className="mt-1 text-3xl font-bold">
            {formatMoney(d.annual, base)}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] p-4">
          <div className="text-xs uppercase tracking-wide text-[var(--color-muted)]">
            Active
          </div>
          <div className="mt-1 text-3xl font-bold">{d.activeCount}</div>
        </div>
      </div>

      {d.missing.length > 0 && (
        <p
          role="status"
          className="mb-6 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-600"
        >
          Couldn&apos;t convert {d.missing.join(", ")} — not included in totals.
          Rates as of {DEFAULT_RATES.asOf}.
        </p>
      )}

      <section>
        <h2 className="mb-3 text-sm font-medium text-[var(--color-muted)]">
          Spend by category (annual)
        </h2>
        {d.byCategory.length === 0 ? (
          <p className="text-sm text-[var(--color-muted)]">No active spend.</p>
        ) : (
          <ul className="space-y-1">
            {d.byCategory.map((c) => (
              <li
                key={c.category}
                className="flex justify-between border-b border-[var(--color-border)] py-2 text-sm"
              >
                <span>{c.category}</span>
                <span className="font-medium">{formatMoney(c.annual, base)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
