/**
 * Canonical Plinth storefront host for mirrored product deep links.
 * Update this single value when moving storefront to Cloudflare (or another host).
 */
export const STOREFRONT_BASE = "https://metalcraft-storefront-eta.vercel.app";

/** Default browse query for anonymous public catalog entry from Plinth market. */
export const PLINTH_SHOP_CATALOG_QUERY = "Metalcraft shop catalog";

/** Storefront `/market` knowledge-search entry (metalcraft-storefront). */
export const PLINTH_MARKETPLACE_SEARCH_QUERY =
  "Metalcraft studios and techniques";

/** Plinth storefront market browse (anonymous public tier). */
export const STOREFRONT_MARKET_URL_EN = `${STOREFRONT_BASE}/en/market`;