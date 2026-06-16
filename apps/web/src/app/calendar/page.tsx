"use client";
import { useState } from "react";
import { useSubscriptions } from "@/data/hooks";
import { chargesForMonth, upcomingList } from "@/lib/calendar";
import { MonthCalendar } from "@/components/month-calendar";
import { formatMoney } from "@/lib/format";

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function CalendarPage() {
  const subs = useSubscriptions();
  const now = new Date();
  const [view, setView] = useState({
    year: now.getFullYear(),
    month0: now.getMonth(),
  });

  if (subs === undefined) {
    return <p className="text-[var(--color-muted)]">Loading…</p>;
  }

  function shift(delta: number) {
    setView((v) => {
      const d = new Date(v.year, v.month0 + delta, 1);
      return { year: d.getFullYear(), month0: d.getMonth() };
    });
  }
  function goToday() {
    const n = new Date();
    setView({ year: n.getFullYear(), month0: n.getMonth() });
  }

  const charges = chargesForMonth(subs, view.year, view.month0);
  const upcoming = upcomingList(subs, todayISO(), 8);
  const todayDay =
    view.year === now.getFullYear() && view.month0 === now.getMonth()
      ? now.getDate()
      : null;
  const monthLabel = new Date(view.year, view.month0, 1).toLocaleString(
    "en-US",
    { month: "long", year: "numeric" },
  );

  const navBtn =
    "rounded-lg border border-[var(--color-border)] px-3 py-1 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)]";

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Calendar</h1>

      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 data-testid="cal-month-label" className="text-lg font-semibold">
              {monthLabel}
            </h2>
            <div className="flex gap-2">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => shift(-1)}
                className={navBtn}
              >
                ‹
              </button>
              <button type="button" onClick={goToday} className={navBtn}>
                Today
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => shift(1)}
                className={navBtn}
              >
                ›
              </button>
            </div>
          </div>
          <MonthCalendar
            year={view.year}
            month0={view.month0}
            charges={charges}
            todayDay={todayDay}
          />
        </div>

        <aside>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-[var(--color-muted)]">
            Upcoming
          </h2>
          {upcoming.length === 0 ? (
            <p className="text-sm text-[var(--color-muted)]">
              No upcoming charges.
            </p>
          ) : (
            <ul className="space-y-2">
              {upcoming.map((u, i) => (
                <li
                  key={i}
                  className="rounded-lg border border-[var(--color-border)] p-2 text-sm"
                >
                  <div className="text-xs text-[var(--color-muted)]">
                    {u.date}
                  </div>
                  <div className="flex justify-between">
                    <span>{u.name}</span>
                    <span className="font-medium">
                      {formatMoney(u.cost, u.currency)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
