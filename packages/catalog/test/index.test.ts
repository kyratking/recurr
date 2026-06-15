import { describe, test, expect } from "bun:test";
import {
  SERVICES,
  getServiceById,
  searchServices,
  listCategories,
} from "@subtracker/catalog";
import type { CatalogService } from "@subtracker/catalog";

describe("public API surface", () => {
  test("exports are wired through the package entry point", () => {
    expect(SERVICES.length).toBeGreaterThan(0);
    expect(getServiceById("netflix")?.name).toBe("Netflix");
    expect(searchServices("spot")[0]?.id).toBe("spotify");
    expect(listCategories()).toContain("Streaming");
    const _typed: CatalogService = SERVICES[0]!;
    expect(_typed.id).toBeString();
  });
});
