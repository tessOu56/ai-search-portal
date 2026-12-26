/**
 * Canonical public site origin for SEO, AEO, sitemaps, and OG URLs.
 *
 * Single typed read of `config/deployment-urls.mjs` (`AI_SEARCH_BASE_URL` /
 * `PUBLIC_AI_SEARCH_BASE_URL`, production fallback). Do not scatter origin
 * string literals in routes or components.
 */

import { AI_SEARCH_BASE_URL } from "../../config/deployment-urls.mjs";

export type SiteOrigin = `${"http" | "https"}://${string}`;

function toSiteOrigin(value: string): SiteOrigin {
  const origin = new URL(value).origin;
  if (origin.startsWith("https://") || origin.startsWith("http://")) {
    return origin as SiteOrigin;
  }
  throw new Error("AI_SEARCH_BASE_URL must resolve to an http(s) origin");
}

/** Configured public origin. Never derived from the inbound Host header. */
export const SITE_ORIGIN: SiteOrigin = toSiteOrigin(AI_SEARCH_BASE_URL);

export function getSiteOrigin(): SiteOrigin {
  return SITE_ORIGIN;
}

/** Absolute URL on the canonical origin (`path` must start with `/`). */
export function absoluteUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return new URL(normalized, `${SITE_ORIGIN}/`).toString();
}
