// apps/web/src/lib/status.ts
import type { SubscriptionStatus } from "@subtracker/store";

export const STATUSES: SubscriptionStatus[] = [
  "active",
  "trial",
  "paused",
  "cancelled",
];

const LABELS: Record<SubscriptionStatus, string> = {
  active: "Active",
  trial: "Trial",
  paused: "Paused",
  cancelled: "Cancelled",
};

export function statusLabel(status: SubscriptionStatus): string {
  return LABELS[status];
}
