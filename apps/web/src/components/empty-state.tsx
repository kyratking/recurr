import Link from "next/link";

export function EmptyState() {
  return (
    <div className="rounded-xl border border-dashed border-[var(--color-border)] p-10 text-center">
      <p className="text-lg font-medium">No subscriptions yet</p>
      <p className="mt-1 text-sm text-[var(--color-muted)]">
        Add your first subscription to start tracking your spending.
      </p>
      <Link
        href="/subscriptions/new"
        className="mt-4 inline-block rounded-lg bg-[var(--color-accent)] px-4 py-2 text-sm font-semibold text-white"
      >
        Add subscription
      </Link>
    </div>
  );
}
