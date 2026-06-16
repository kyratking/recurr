import { describe, test, expect, afterEach, beforeEach } from "bun:test";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import CalendarPage from "../src/app/calendar/page";
import { getDb, getRepo } from "../src/data/db";

afterEach(cleanup);
beforeEach(async () => {
  await getDb().subscriptions.clear();
});

describe("Calendar page", () => {
  test("shows the Upcoming agenda with an active sub's charge", async () => {
    await getRepo().create({
      name: "Netflix",
      cost: 15.49,
      currency: "USD",
      intervalUnit: "month",
      intervalCount: 1,
      anchorDate: "2024-01-31",
      category: "Streaming",
      status: "active",
    });
    render(<CalendarPage />);
    await waitFor(() => {
      expect(screen.getByText(/upcoming/i)).toBeDefined();
    });
    expect(screen.getByText("Netflix")).toBeDefined();
  });

  test("month navigation changes the displayed month", async () => {
    render(<CalendarPage />);
    await waitFor(() => {
      expect(screen.getByTestId("cal-month-label")).toBeDefined();
    });
    const before = screen.getByTestId("cal-month-label").textContent;
    fireEvent.click(screen.getByRole("button", { name: /next month/i }));
    const after = screen.getByTestId("cal-month-label").textContent;
    expect(after).not.toBe(before);
  });
});
