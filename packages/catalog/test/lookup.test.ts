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
    // "YouTube Premium" is the only name starting with "y"; "Disney+" merely
    // contains it, so YouTube must rank first and the substring match follows.
    const results = searchServices("y");
    expect(results[0]?.id).toBe("youtube-premium");
    expect(results.map((s) => s.id)).toContain("disney-plus");
  });

  test("respects the limit", () => {
    expect(searchServices("o", 2)).toHaveLength(2);
  });

  test("the limit is applied after ranking, keeping prefix matches", () => {
    // "Spotify" starts with "sp"; no other name does. Even with limit 1 the
    // prefix match must survive over any substring match.
    const results = searchServices("sp", 1);
    expect(results).toHaveLength(1);
    expect(results[0]?.id).toBe("spotify");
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
