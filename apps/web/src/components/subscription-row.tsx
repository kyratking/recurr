"use client";
import Link from "next/link";
import type { Subscription } from "@subtracker/store";
import { nextChargeFor } from "@subtracker/store";
import { getServiceById } from "@subtracker/catalog";
import { getRepo } from "@/data/db";
import { formatMoney } from "@/lib/format";
import { StatusBadge } from "./status-badge";

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function SubscriptionRow({ sub }: { sub: Subscription }) {
  const next = nextChargeFor(sub, today());
  const cancelUrl = sub.serviceId
    ? getServiceById(sub.serviceId)?.cancelUrl
    : undefined;

  return (
    <li className="flex items-center gap-4 border-b border-[var(--color-border)] py-3">
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="font-medium text-[var(--color-text)]">
            {sub.name}
          </span>
          <StatusBadge status={sub.status} />
        </div>
        <div className="text-sm text-[var(--color-muted)]">
          {sub.category} · next charge {next}
        </div>
      </div>
      <div className="text-right font-semibold text-[var(--color-text)]">
        {formatMoney(sub.cost, sub.currency)}
      </div>
      <div className="flex items-center gap-2">
        {cancelUrl && (
          <a
            href={cancelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-[var(--color-accent)]"
          >
            Cancel guide
          </a>
        )}
        <Link
          href={`/subscriptions/${sub.id}/edit`}
          className="text-sm text-[var(--color-muted)] hover:text-[var(--color-text)]"
        >
          Edit
        </Link>
        <button
          type="button"
          aria-label={`Delete ${sub.name}`}
          onClick={() => getRepo().remove(sub.id)}
          className="text-sm text-[var(--color-muted)] hover:text-rose-500"
        >
          Delete
        </button>
      </div>
    </li>
  );
}
