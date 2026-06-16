"use client";
import { groupByDay } from "@/lib/calendar";
import type { DayCharge } from "@/lib/calendar";
import { formatMoney } from "@/lib/format";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MAX_CHIPS = 2;

interface Cell {
  day: number;
  current: boolean;
}

export function MonthCalendar({
  year,
  month0,
  charges,
  todayDay,
}: {
  year: number;
  month0: number;
  charges: DayCharge[];
  todayDay?: number | null;
}) {
  const daysInMonth = new Date(year, month0 + 1, 0).getDate();
  const firstWeekday = new Date(year, month0, 1).getDay();
  const prevMonthDays = new Date(year, month0, 0).getDate();
  const byDay = groupByDay(charges);

  const cells: Cell[] = [];
  for (let i = 0; i < firstWeekday; i += 1) {
    cells.push({ day: prevMonthDays - firstWeekday + 1 + i, current: false });
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push({ day: d, current: true });
  }
  let nextDay = 1;
  while (cells.length % 7 !== 0) {
    cells.push({ day: nextDay, current: false });
    nextDay += 1;
  }

  return (
    <div className="w-full">
      <div className="grid grid-cols-7 gap-1.5 text-xs uppercase tracking-wide text-[var(--color-muted)]">
        {WEEKDAYS.map((w) => (
          <div key={w} className="px-1 py-1">
            {w}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((cell, i) => {
          const dayCharges = cell.current ? (byDay.get(cell.day) ?? []) : [];
          const isToday = cell.current && todayDay === cell.day;
          return (
            <div
              key={i}
              data-testid="cal-cell"
              aria-current={isToday ? "date" : undefined}
              className={[
                "min-h-[72px] rounded-lg border p-1.5 text-sm",
                cell.current
                  ? "border-[var(--color-border)]"
                  : "border-[var(--color-border)]/40",
                isToday ? "outline outline-2 outline-[var(--color-accent)]" : "",
              ].join(" ")}
            >
              <div
                className={
                  cell.current
                    ? "text-xs text-[var(--color-text)]"
                    : "text-xs text-[var(--color-muted)]"
                }
              >
                {cell.day}
              </div>
              <div className="mt-1 space-y-1">
                {dayCharges.slice(0, MAX_CHIPS).map((c, j) => (
                  <div
                    key={j}
                    title={`${c.name} · ${formatMoney(c.cost, c.currency)}`}
                    className="truncate rounded bg-[var(--color-accent)]/15 px-1.5 py-0.5 text-[10px] text-[var(--color-accent)]"
                  >
                    {c.name} · {formatMoney(c.cost, c.currency)}
                  </div>
                ))}
                {dayCharges.length > MAX_CHIPS && (
                  <div className="text-[10px] text-[var(--color-muted)]">
                    +{dayCharges.length - MAX_CHIPS} more
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
