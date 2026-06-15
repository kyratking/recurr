import { describe, test, expect } from "bun:test";
import {
  getServiceById,
  searchServices,
  listCategories,
} from "../src/lookup";

describe("getServiceById", () => {
  test("returns the matching service", () => {
    expect(getServiceById("netflix")?.name).toBe("Netflix");
  });

  test("returns undefined for an unknown id", () => {
    expect(getServiceById("nope")).toBeUndefined();
  });
});

describe("searchServices", () => {
  test("finds a service by name substring", () => {
    const results = searchServices("netflix");
    expect(results[0]?.id).toBe("netflix");
  });

  test("is case-insensitive", () => {
    expect(searchServices("NETFLIX")[0]?.id).toBe("netflix");
  });

  test("matches a substring that is not a prefix", () => {
    expect(searchServices("prime").map((s) => s.id)).toContain("amazon-prime");
  });

  test("ranks prefix matches ahead of mere substring matches", () => {
    const results = searchServices("y");
    expect(results[0]?.id).toBe("youtube-premium");
    expect(results.length).toBeGreaterThan(1);
  });

  test("respects the limit", () => {
    expect(searchServices("o", 2)).toHaveLength(2);
  });

  test("returns an empty array for a blank query", () => {
    expect(searchServices("   ")).toEqual([]);
  });
});

describe("listCategories", () => {
  test("returns distinct categories sorted alphabetically", () => {
    expect(listCategories()).toEqual([
      "Fitness",
      "Music",
      "News",
      "Software",
      "Streaming",
    ]);
  });
});
