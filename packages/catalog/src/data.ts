// packages/catalog/src/data.ts
import type { CatalogService } from "./types";

/**
 * Curated seed of popular services. Intentionally small for v1; the shape is
 * designed to scale toward a large library later. Logos are added with UI assets.
 */
export const SERVICES: CatalogService[] = [
  { id: "netflix", name: "Netflix", category: "Streaming", cancelUrl: "https://www.netflix.com/cancelplan" },
  { id: "disney-plus", name: "Disney+", category: "Streaming", cancelUrl: "https://www.disneyplus.com/account/subscription" },
  { id: "youtube-premium", name: "YouTube Premium", category: "Streaming", cancelUrl: "https://www.youtube.com/paid_memberships" },
  { id: "hulu", name: "Hulu", category: "Streaming", cancelUrl: "https://secure.hulu.com/account" },
  { id: "amazon-prime", name: "Amazon Prime", category: "Streaming", cancelUrl: "https://www.amazon.com/gp/primecentral" },
  { id: "apple-tv-plus", name: "Apple TV+", category: "Streaming", cancelUrl: "https://support.apple.com/billing" },
  { id: "hbo-max", name: "HBO Max", category: "Streaming", cancelUrl: "https://www.max.com/account" },
  { id: "spotify", name: "Spotify", category: "Music", cancelUrl: "https://www.spotify.com/account/subscription/" },
  { id: "adobe-cc", name: "Adobe Creative Cloud", category: "Software", cancelUrl: "https://account.adobe.com/plans" },
  { id: "microsoft-365", name: "Microsoft 365", category: "Software", cancelUrl: "https://account.microsoft.com/services" },
  { id: "notion", name: "Notion", category: "Software", cancelUrl: "https://www.notion.so/help/cancel-subscription" },
  { id: "dropbox", name: "Dropbox", category: "Software", cancelUrl: "https://www.dropbox.com/account/plan" },
  { id: "github", name: "GitHub", category: "Software", cancelUrl: "https://github.com/settings/billing" },
  { id: "google-one", name: "Google One", category: "Software", cancelUrl: "https://one.google.com/settings" },
  { id: "peloton", name: "Peloton", category: "Fitness", cancelUrl: "https://www.onepeloton.com/membership" },
  { id: "nyt", name: "The New York Times", category: "News", cancelUrl: "https://www.nytimes.com/subscription" },
];
