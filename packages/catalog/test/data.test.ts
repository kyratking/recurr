import { describe, test, expect } from "bun:test";
import { SERVICES } from "../src/data";

describe("SERVICES seed integrity", () => {
  test("is non-empty", () => {
    expect(SERVICES.length).toBeGreaterThan(0);
  });

  test("every entry has non-empty id, name, and category", () => {
    for (const s of SERVICES) {
      expect(s.id.trim()).not.toBe("");
      expect(s.name.trim()).not.toBe("");
      expect(s.category.trim()).not.toBe("");
    }
  });

  test("ids are unique", () => {
    const ids = SERVICES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("ids are kebab-case slugs", () => {
    for (const s of SERVICES) {
      expect(s.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
  });

  test("cancelUrl, when present, is an https URL", () => {
    for (const s of SERVICES) {
      if (s.cancelUrl !== undefined) {
        expect(s.cancelUrl).toMatch(/^https:\/\//);
      }
    }
  });
});
