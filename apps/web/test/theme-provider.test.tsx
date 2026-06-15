import { describe, test, expect, afterEach, beforeEach } from "bun:test";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { ThemeProvider, useTheme } from "../src/theme/theme-provider";

afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.removeAttribute("data-accent");
  document.documentElement.style.removeProperty("--accent");
});

function Controls() {
  const { mode, accent, toggleMode, setAccent } = useTheme();
  return (
    <div>
      <span data-testid="mode">{mode}</span>
      <span data-testid="accent">{accent}</span>
      <button onClick={toggleMode}>toggle</button>
      <button onClick={() => setAccent("emerald")}>emerald</button>
    </div>
  );
}

describe("ThemeProvider", () => {
  test("defaults to violet accent and applies attributes to <html>", () => {
    render(
      <ThemeProvider>
        <Controls />
      </ThemeProvider>,
    );
    expect(screen.getByTestId("accent").textContent).toBe("violet");
    expect(document.documentElement.getAttribute("data-accent")).toBe("violet");
  });

  test("toggleMode flips the mode, updates <html> and persists", () => {
    render(
      <ThemeProvider>
        <Controls />
      </ThemeProvider>,
    );
    const before = screen.getByTestId("mode").textContent;
    fireEvent.click(screen.getByText("toggle"));
    const after = screen.getByTestId("mode").textContent;
    expect(after).not.toBe(before);
    expect(document.documentElement.getAttribute("data-theme")).toBe(after);
    expect(localStorage.getItem("recurr.theme")).toBe(after);
  });

  test("setAccent updates context, <html>, the --accent CSS var, and persists", () => {
    render(
      <ThemeProvider>
        <Controls />
      </ThemeProvider>,
    );
    fireEvent.click(screen.getByText("emerald"));
    expect(screen.getByTestId("accent").textContent).toBe("emerald");
    expect(document.documentElement.getAttribute("data-accent")).toBe("emerald");
    expect(localStorage.getItem("recurr.accent")).toBe("emerald");
    expect(
      document.documentElement.style.getPropertyValue("--accent"),
    ).not.toBe("");
  });
});
