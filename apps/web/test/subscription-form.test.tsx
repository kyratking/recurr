import { describe, test, expect, afterEach, beforeEach } from "bun:test";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from "@testing-library/react";
import { SubscriptionForm } from "../src/components/subscription-form";
import { getDb, getRepo } from "../src/data/db";

afterEach(cleanup);
beforeEach(async () => {
  await getDb().subscriptions.clear();
});

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

describe("SubscriptionForm (create)", () => {
  test("creates a subscription from valid input and calls onSaved", async () => {
    let saved = false;
    render(<SubscriptionForm onSaved={() => (saved = true)} />);

    fireEvent.change(screen.getByRole("combobox", { name: "Name" }), {
      target: { value: "Netflix" },
    });
    fill("Cost", "15.49");
    fill("Anchor date", "2024-01-31");
    fill("Category", "Streaming");
    fireEvent.submit(
      screen.getByRole("button", { name: /save/i }).closest("form")!,
    );

    await waitFor(async () => {
      const all = await getRepo().list();
      expect(all).toHaveLength(1);
    });
    const all = await getRepo().list();
    expect(all[0]?.name).toBe("Netflix");
    expect(all[0]?.cost).toBe(15.49);
    expect(saved).toBe(true);
  });

  test("shows an inline error and saves nothing when validation fails", async () => {
    render(<SubscriptionForm onSaved={() => {}} />);
    fill("Cost", "-5");
    fill("Anchor date", "2024-01-31");
    fireEvent.submit(
      screen.getByRole("button", { name: /save/i }).closest("form")!,
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeDefined();
    });
    expect(await getRepo().list()).toHaveLength(0);
  });
});

describe("SubscriptionForm (edit)", () => {
  test("prefills from an existing subscription and updates it", async () => {
    const created = await getRepo().create({
      name: "Spotify",
      cost: 11.99,
      currency: "USD",
      intervalUnit: "month",
      intervalCount: 1,
      anchorDate: "2024-02-15",
      category: "Music",
    });
    let saved = false;
    render(
      <SubscriptionForm initial={created} onSaved={() => (saved = true)} />,
    );
    expect((screen.getByLabelText("Cost") as HTMLInputElement).value).toBe(
      "11.99",
    );
    fill("Cost", "13.99");
    fireEvent.submit(
      screen.getByRole("button", { name: /save/i }).closest("form")!,
    );

    await waitFor(async () => {
      const updated = await getRepo().get(created.id);
      expect(updated?.cost).toBe(13.99);
    });
    expect(saved).toBe(true);
  });
});
