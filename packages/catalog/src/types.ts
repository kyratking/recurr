// packages/catalog/src/types.ts

/** A known subscription service, used for two-tap entry and cancel links. */
export interface CatalogService {
  /** Stable kebab-case slug, e.g. "netflix". Referenced by Subscription.serviceId. */
  id: string;
  name: string;
  /** Default category suggested when adding this service. */
  category: string;
  /** Deep link to the provider's cancel/manage page, when known. */
  cancelUrl?: string;
  /** Logo asset slug or URL. Populated when UI assets are added (not yet). */
  logo?: string;
}
