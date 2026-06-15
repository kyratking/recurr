import type { SubscriptionStatus } from "@subtracker/store";
import { statusLabel } from "@/lib/status";

const TONE: Record<SubscriptionStatus, string> = {
  active: "bg-[var(--color-accent)] text-white",
  trial: "bg-amber-500 text-white",
  paused: "bg-[var(--color-surface)] text-[var(--color-muted)]",
  cancelled:
    "bg-[var(--color-surface)] text-[var(--color-muted)] line-through",
};

export function StatusBadge({ status }: { status: SubscriptionStatus }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-medium ${TONE[status]}`}
    >
      {statusLabel(status)}
    </span>
  );
}
