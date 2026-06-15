"use client";
import type { Subscription } from "@subtracker/store";
import { toCsv } from "@/lib/csv";

export function CsvExportButton({
  subscriptions,
}: {
  subscriptions: Subscription[];
}) {
  function handleExport() {
    const blob = new Blob([toCsv(subscriptions)], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "recurr-subscriptions.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={handleExport}
      disabled={subscriptions.length === 0}
      className="rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm font-medium text-[var(--color-text)] disabled:opacity-50"
    >
      Export CSV
    </button>
  );
}
