import { describe, test, expect, afterEach } from "bun:test";
import { render, screen, cleanup } from "@testing-library/react";
import { MonthCalendar } from "../src/components/month-calendar";
import type { DayCharge } from "../src/lib/calendar";

afterEach(cleanup);

// June 2026: the 1st is a Monday -> 1 leading spillover (May 31), 30 days,
// 4 trailing (Jul 1-4) = 35 cells. June has no 31st, so "31" is only spillover.
const YEAR = 2026;
const MONTH0 = 5;

describe("MonthCalendar", () => {
  test("renders a full 7-column grid including spillover cells", () => {
    render(<MonthCalendar year={YEAR} month0={MONTH0} charges={[]} />);
    expect(screen.getAllByTestId("cal-cell")).toHaveLength(35);
    expect(screen.getByText("31")).toBeDefined();
  });

  test("shows a charge as an in-cell chip with name and amount", () => {
    const charges: DayCharge[] = [
      { day: 30, name: "Netflix", cost: 15.49, currency: "USD" },
    ];
    render(<MonthCalendar year={YEAR} month0={MONTH0} charges={charges} />);
    expect(screen.getByText("Netflix · $15.49")).toBeDefined();
  });

  test("collapses extra charges into a +N more line", () => {
    const charges: DayCharge[] = [
      { day: 10, name: "A", cost: 1, currency: "USD" },
      { day: 10, name: "B", cost: 2, currency: "USD" },
      { day: 10, name: "C", cost: 3, currency: "USD" },
    ];
    render(<MonthCalendar year={YEAR} month0={MONTH0} charges={charges} />);
    expect(screen.getByText("+1 more")).toBeDefined();
  });

  test("marks today when todayDay is provided", () => {
    const { container } = render(
      <MonthCalendar year={YEAR} month0={MONTH0} charges={[]} todayDay={16} />,
    );
    expect(container.querySelector('[aria-current="date"]')).not.toBeNull();
  });
});
