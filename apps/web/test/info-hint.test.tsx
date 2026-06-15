import { describe, test, expect, afterEach } from "bun:test";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { InfoHint } from "../src/components/info-hint";

afterEach(cleanup);

describe("InfoHint", () => {
  test("hides the help text until the button is clicked", () => {
    render(<InfoHint label="What is X?" text="Helpful explanation." />);
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  test("reveals the help text on click", () => {
    render(<InfoHint label="What is X?" text="Helpful explanation." />);
    fireEvent.click(screen.getByRole("button", { name: "What is X?" }));
    expect(screen.getByRole("tooltip").textContent).toBe("Helpful explanation.");
  });

  test("toggles off on a second click", () => {
    render(<InfoHint label="What is X?" text="Helpful explanation." />);
    const btn = screen.getByRole("button", { name: "What is X?" });
    fireEvent.click(btn);
    fireEvent.click(btn);
    expect(screen.queryByRole("tooltip")).toBeNull();
  });
});
