import { describe, test, expect, afterEach, beforeEach } from "bun:test";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import CalendarPage from "../src/app/calendar/page";
import { getDb, getRepo } from "../src/data/db";

afterEach(cleanup);
beforeEach(async () => {
  await getDb().subscriptions.clear();
});

describe("Calendar page", () => {
  test("renders and lists an upcoming charge for an active sub", async () => {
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
});
