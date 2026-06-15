"use client";
import { useSubscriptions } from "@/data/hooks";
import { chargesForMonth, upcomingList } from "@/lib/calendar";
import { MonthCalendar } from "@/components/month-calendar";
import { formatMoney } from "@/lib/format";

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function CalendarPage() {
  const subs = useSubscriptions();
  if (subs === undefined) {
    return <p className="text-[var(--color-muted)]">Loading…</p>;
  }

  const now = new Date();
  const year = now.getFullYear();
  const month0 = now.getMonth();
  const charges = chargesForMonth(subs, year, month0);
  const upcoming = upcomingList(subs, todayISO(), 10);

  const monthName = now.toLocaleString("en-US", { month: "long" });

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">
        Calendar — {monthName} {year}
      </h1>

      <div className="mb-8">
        <MonthCalendar year={year} month0={month0} charges={charges} />
      </div>

      <section>
        <h2 className="mb-3 text-sm font-medium text-[var(--color-muted)]">
          Upcoming charges
        </h2>
        {upcoming.length === 0 ? (
          <p className="text-sm text-[var(--color-muted)]">
            No upcoming charges.
          </p>
        ) : (
          <ul className="space-y-1">
            {upcoming.map((u, i) => (
              <li
                key={i}
                className="flex justify-between border-b border-[var(--color-border)] py-2 text-sm"
              >
                <span>
                  {u.date} · <span>{u.name}</span>
                </span>
                <span className="font-medium">
                  {formatMoney(u.cost, u.currency)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
