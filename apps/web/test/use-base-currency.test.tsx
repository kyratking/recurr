import { describe, test, expect, afterEach, beforeEach } from "bun:test";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { useBaseCurrency } from "../src/data/use-base-currency";

afterEach(cleanup);
beforeEach(() => localStorage.clear());

function Harness() {
  const [base, setBase] = useBaseCurrency();
  return (
    <div>
      <span data-testid="base">{base}</span>
      <button onClick={() => setBase("EUR")}>eur</button>
    </div>
  );
}

describe("useBaseCurrency", () => {
  test("defaults to USD", () => {
    render(<Harness />);
    expect(screen.getByTestId("base").textContent).toBe("USD");
  });
  test("setting persists to localStorage and updates state", () => {
    render(<Harness />);
    fireEvent.click(screen.getByText("eur"));
    expect(screen.getByTestId("base").textContent).toBe("EUR");
    expect(localStorage.getItem("recurr.baseCurrency")).toBe("EUR");
  });
  test("reads an existing stored value", () => {
    localStorage.setItem("recurr.baseCurrency", "GBP");
    render(<Harness />);
    expect(screen.getByTestId("base").textContent).toBe("GBP");
  });
});
