/**
 * Cross-site search URL contract from metalcraft-storefront → portal `/en/search`.
 */

import {
  AI_SEARCH_BASE_URL,
  buildStorefrontWorksUrl,
  DEFAULT_STOREFRONT_LOCALE_EN,
} from "../../../config/deployment-urls.mjs";

export type PlinthStorefrontPortalSearchParams = {
  q: string;
  scope?: string;
  pack?: string;
};

const EXAMPLE_PRODUCT_ID = "prod-mat-2";

/** Product-page deep link pattern (observed on LIVE storefront). */
export const STOREFRONT_PRODUCT_PAGE_PORTAL_SEARCH_EXAMPLE = `${AI_SEARCH_BASE_URL}/en/search?q=925+silver+925+%E9%8A%80%E7%B7%9A+1mm%C3%971m&scope=public`;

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
  return buildStorefrontWorksUrl(DEFAULT_STOREFRONT_LOCALE_EN, productId);
}

export function buildPortalPublicSearchUrl(params: {
  q: string;
  pack?: string;
  localePath?: string;
}): string {
  const localePath = params.localePath ?? "/en/search";
  const url = new URL(`${AI_SEARCH_BASE_URL}${localePath}`);
  url.searchParams.set("q", params.q);
  url.searchParams.set("scope", "public");
  if (params.pack) url.searchParams.set("pack", params.pack);
  return url.toString();
}

export const ACCEPTANCE_STOREFRONT_PRODUCT_PATH =
  expectedStorefrontProductPath(EXAMPLE_PRODUCT_ID);
