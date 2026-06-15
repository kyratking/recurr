import { describe, test, expect, beforeEach } from "bun:test";
import { THEME_BOOTSTRAP } from "../src/theme/theme-script";
import { ACCENTS } from "../src/theme/accents";

beforeEach(() => {
  localStorage.clear();
  const el = document.documentElement;
  el.removeAttribute("data-theme");
  el.removeAttribute("data-accent");
  el.style.removeProperty("--accent");
});

describe("THEME_BOOTSTRAP", () => {
  test("applies a stored non-violet accent's shade for the stored mode (no flash)", () => {
    localStorage.setItem("recurr.theme", "dark");
    localStorage.setItem("recurr.accent", "emerald");
    new Function(THEME_BOOTSTRAP)();
    const el = document.documentElement;
    expect(el.getAttribute("data-theme")).toBe("dark");
    expect(el.getAttribute("data-accent")).toBe("emerald");
    expect(el.style.getPropertyValue("--accent")).toBe(ACCENTS.emerald.dark);
  });

  test("falls back to violet for an unknown stored accent", () => {
    localStorage.setItem("recurr.theme", "light");
    localStorage.setItem("recurr.accent", "not-a-real-accent");
    new Function(THEME_BOOTSTRAP)();
    const el = document.documentElement;
    expect(el.getAttribute("data-accent")).toBe("violet");
    expect(el.style.getPropertyValue("--accent")).toBe(ACCENTS.violet.light);
  });
});
