import { describe, test, expect, afterEach, beforeEach } from "bun:test";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import Home from "../src/app/page";
import { getDb, getRepo } from "../src/data/db";

afterEach(cleanup);
beforeEach(async () => {
  await getDb().subscriptions.clear();
  localStorage.clear();
});

describe("Dashboard page", () => {
  test("shows zero totals with no subscriptions", async () => {
    render(<Home />);
    await waitFor(() => {
      expect(screen.getByText(/monthly/i)).toBeDefined();
    });
    expect(screen.getAllByText("$0.00").length).toBeGreaterThan(0);
  });

  test("shows annualized total and active count", async () => {
    await getRepo().create({
      name: "Yearly Thing",
      cost: 120,
      currency: "USD",
      intervalUnit: "year",
      intervalCount: 1,
      anchorDate: "2024-01-15",
      category: "Software",
      status: "active",
    });
    render(<Home />);
    await waitFor(() => {
      // $120 annual appears in the Annual card and in the by-category row
      expect(screen.getAllByText("$120.00").length).toBeGreaterThan(0);
    });
    expect(screen.getByText("$10.00")).toBeDefined();
  });

  test("warns when a currency cannot be converted", async () => {
    await getRepo().create({
      name: "Odd",
      cost: 10,
      currency: "XYZ",
      intervalUnit: "year",
      intervalCount: 1,
      anchorDate: "2024-01-15",
      category: "Other",
      status: "active",
    });
    render(<Home />);
    await waitFor(() => {
      expect(screen.getByText(/couldn't convert/i)).toBeDefined();
    });
    expect(screen.getByText(/XYZ/)).toBeDefined();
  });
});
