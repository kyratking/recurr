import { describe, test, expect, afterEach, beforeEach } from "bun:test";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from "@testing-library/react";
import SubscriptionsPage from "../src/app/subscriptions/page";
import { getDb, getRepo } from "../src/data/db";

afterEach(cleanup);
beforeEach(async () => {
  await getDb().subscriptions.clear();
});

describe("SubscriptionsPage", () => {
  test("shows the empty state when there are no subscriptions", async () => {
    render(<SubscriptionsPage />);
    await waitFor(() => {
      expect(screen.getByText(/no subscriptions yet/i)).toBeDefined();
    });
  });

  test("lists subscriptions with formatted cost and status", async () => {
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
    render(<SubscriptionsPage />);
    await waitFor(() => {
      expect(screen.getByText("Netflix")).toBeDefined();
    });
    expect(screen.getByText("$15.49")).toBeDefined();
    expect(screen.getByText("Active")).toBeDefined();
  });

  test("deletes a subscription", async () => {
    const created = await getRepo().create({
      name: "Spotify",
      cost: 11.99,
      currency: "USD",
      intervalUnit: "month",
      intervalCount: 1,
      anchorDate: "2024-02-15",
      category: "Music",
    });
    render(<SubscriptionsPage />);
    await waitFor(() => expect(screen.getByText("Spotify")).toBeDefined());
    fireEvent.click(screen.getByRole("button", { name: /delete spotify/i }));
    await waitFor(async () => {
      expect(await getRepo().get(created.id)).toBeUndefined();
    });
  });
});
