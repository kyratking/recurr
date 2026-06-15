import "fake-indexeddb/auto";
import { describe, test, expect, afterEach } from "bun:test";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import { useSubscriptions } from "../src/data/hooks";
import { getRepo } from "../src/data/db";

afterEach(cleanup);

function List() {
  const subs = useSubscriptions();
  return (
    <ul>
      {(subs ?? []).map((s) => (
        <li key={s.id}>{s.name}</li>
      ))}
    </ul>
  );
}

describe("useSubscriptions", () => {
  test("reactively reflects repository writes", async () => {
    render(<List />);
    await getRepo().create({
      name: "Netflix",
      cost: 15.49,
      currency: "USD",
      intervalUnit: "month",
      intervalCount: 1,
      anchorDate: "2024-01-31",
      category: "Streaming",
    });
    await waitFor(() => {
      expect(screen.getByText("Netflix")).toBeDefined();
    });
  });
});
