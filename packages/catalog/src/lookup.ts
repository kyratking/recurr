// packages/catalog/src/lookup.ts
import { SERVICES } from "./data";
import type { CatalogService } from "./types";

/** Look up a service by its exact id. */
export function getServiceById(id: string): CatalogService | undefined {
  return SERVICES.find((s) => s.id === id);
}

/**
 * Case-insensitive name search. Services whose name *starts with* the query
 * rank ahead of those that merely *contain* it; ties break alphabetically.
 * A blank query returns no results. `limit` caps the result count.
 */
export function searchServices(query: string, limit = 10): CatalogService[] {
  const q = query.trim().toLowerCase();
  if (q === "") {
    return [];
  }

  const matches = SERVICES.filter((s) => s.name.toLowerCase().includes(q));
  matches.sort((a, b) => {
    const aPrefix = a.name.toLowerCase().startsWith(q) ? 0 : 1;
    const bPrefix = b.name.toLowerCase().startsWith(q) ? 0 : 1;
    if (aPrefix !== bPrefix) {
      return aPrefix - bPrefix;
    }
    return a.name.localeCompare(b.name);
  });

  return matches.slice(0, limit);
}

/** The distinct service categories, sorted alphabetically. */
export function listCategories(): string[] {
  return [...new Set(SERVICES.map((s) => s.category))].sort();
}
