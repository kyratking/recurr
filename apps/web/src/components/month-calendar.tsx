"use client";
import type { DayCharge } from "@/lib/calendar";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function MonthCalendar({
  year,
  month0,
  charges,
}: {
  year: number;
  month0: number;
  charges: DayCharge[];
}) {
  const daysInMonth = new Date(year, month0 + 1, 0).getDate();
  const firstWeekday = new Date(year, month0, 1).getDay();
  const chargedDays = new Set(charges.map((c) => c.day));

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);

  return (
    <div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-[var(--color-muted)]">
        {WEEKDAYS.map((w) => (
          <div key={w} className="py-1">
            {w}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => (
          <div
            key={i}
            className="aspect-square rounded-lg border border-[var(--color-border)] p-1 text-sm"
          >
            {d !== null && (
              <div className="flex h-full flex-col">
                <span>{d}</span>
                {chargedDays.has(d) && (
                  <span className="mt-auto h-2 w-2 rounded-full bg-[var(--color-accent)]" />
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
