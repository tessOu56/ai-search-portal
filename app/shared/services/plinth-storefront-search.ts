/**
 * Cross-site search URL contract from metalcraft-storefront → portal `/en/search`.
 */

import { STOREFRONT_BASE } from "../../../config/plinth-storefront.mjs";

export type PlinthStorefrontPortalSearchParams = {
  q: string;
  scope?: string;
  pack?: string;
};

/** Product-page deep link pattern (observed on LIVE storefront prod-mat-2). */
export const STOREFRONT_PRODUCT_PAGE_PORTAL_SEARCH_EXAMPLE =
  "https://ai.tess-portfolio.workers.dev/en/search?q=925+silver+925+%E9%8A%80%E7%B7%9A+1mm%C3%971m&scope=public";

export function parsePlinthPortalSearchUrl(
  href: string
): PlinthStorefrontPortalSearchParams | null {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (!url.pathname.endsWith("/search")) return null;
  const q = url.searchParams.get("q");
  if (q === null) return null;
  return {
    q,
    scope: url.searchParams.get("scope") ?? undefined,
    pack: url.searchParams.get("pack") ?? undefined,
  };
}

export function expectedStorefrontProductPath(productId: string): string {
  return `${STOREFRONT_BASE}/en/works/${productId}`;
}
