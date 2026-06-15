"use client";
import Link from "next/link";
import { useSubscriptions } from "@/data/hooks";
import { SubscriptionRow } from "@/components/subscription-row";
import { EmptyState } from "@/components/empty-state";

export default function SubscriptionsPage() {
  const subs = useSubscriptions();

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Subscriptions</h1>
        <Link
          href="/subscriptions/new"
          className="rounded-lg bg-[var(--color-accent)] px-4 py-2 text-sm font-semibold text-white"
        >
          Add
        </Link>
      </div>

      {subs === undefined ? (
        <p className="text-[var(--color-muted)]">Loading…</p>
      ) : subs.length === 0 ? (
        <EmptyState />
      ) : (
        <ul>
          {subs.map((sub) => (
            <SubscriptionRow key={sub.id} sub={sub} />
          ))}
        </ul>
      )}
    </div>
  );
}
