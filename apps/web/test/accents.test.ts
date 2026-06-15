import { describe, test, expect } from "bun:test";
import { ACCENTS, ACCENT_IDS, DEFAULT_ACCENT, isAccentId } from "../src/theme/accents";

describe("accents", () => {
  test("there are 13 accents and violet is the default", () => {
    expect(ACCENT_IDS).toHaveLength(13);
    expect(DEFAULT_ACCENT).toBe("violet");
    expect(ACCENT_IDS).toContain("violet");
  });

  test("every accent has a light and dark hex shade", () => {
    for (const id of ACCENT_IDS) {
      const a = ACCENTS[id];
      expect(a.light).toMatch(/^#[0-9a-f]{6}$/i);
      expect(a.dark).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  test("isAccentId narrows known ids and rejects others", () => {
    expect(isAccentId("violet")).toBe(true);
    expect(isAccentId("not-a-color")).toBe(false);
  });
});
