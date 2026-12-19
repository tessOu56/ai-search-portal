/**
 * Cross-app deployment URL contract (single source for portal + scripts).
 * Override via env; never hardcode origins in feature code.
 */

/** @param {string} value */
function stripTrailingSlash(value) {
  let out = value;
  while (out.length > 1 && out.endsWith("/")) {
    out = out.slice(0, -1);
  }
  return out;
}

/** @param {string} name */
function readEnv(name) {
  if (typeof process === "undefined" || !process.env) return undefined;
  const raw = process.env[name];
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * @param {string[]} envNames
 * @param {string} fallback
 */
function readBaseUrl(envNames, fallback) {
  for (const name of envNames) {
    const raw = readEnv(name);
    if (raw) return stripTrailingSlash(raw);
  }
  return stripTrailingSlash(fallback);
}

export const AI_SEARCH_BASE_URL = readBaseUrl(
  ["AI_SEARCH_BASE_URL", "PUBLIC_AI_SEARCH_BASE_URL"],
  "https://ai.tess-portfolio.workers.dev"
);

/** Electron shell + local dev default; override in desktop CI or `.env`. */
export const PORTAL_APP_URL = readBaseUrl(
  ["PORTAL_APP_URL", "PUBLIC_PORTAL_APP_URL"],
  process.env.NODE_ENV === "production"
    ? AI_SEARCH_BASE_URL
    : "http://localhost:5173"
);

export const STOREFRONT_BASE_URL = readBaseUrl(
  ["STOREFRONT_BASE_URL", "PUBLIC_STOREFRONT_BASE_URL"],
  "https://metalcraft-storefront-eta.vercel.app"
);

export const EVENT_PORTAL_BASE_URL = readBaseUrl(
  ["EVENT_PORTAL_BASE_URL", "PUBLIC_EVENT_PORTAL_BASE_URL"],
  "https://nx-event-portal.vercel.app"
);

/** Storefront shop browse segment (metalcraft-storefront: `/{locale}/shop`). */
export const STOREFRONT_SHOP_PATH = "/shop";

/** Legacy alias used by sync scripts and mirrors. */
export const STOREFRONT_BASE = STOREFRONT_BASE_URL;

export const DEFAULT_STOREFRONT_LOCALE_EN = "en";
export const DEFAULT_STOREFRONT_LOCALE_ZH_TW = "zh-TW";

/** Default browse query for anonymous public catalog entry from Plinth shop. */
export const PLINTH_SHOP_CATALOG_QUERY = "Metalcraft shop catalog";

/** Portal-wide keyword entry used by storefront knowledge-search deep links. */
export const PLINTH_MARKETPLACE_SEARCH_QUERY =
  "Metalcraft studios and techniques";

/**
 * @param {string} [locale]
 */
export function buildStorefrontShopUrl(locale = DEFAULT_STOREFRONT_LOCALE_EN) {
  const safeLocale =
    locale === DEFAULT_STOREFRONT_LOCALE_ZH_TW
      ? DEFAULT_STOREFRONT_LOCALE_ZH_TW
      : DEFAULT_STOREFRONT_LOCALE_EN;
  return `${STOREFRONT_BASE_URL}/${safeLocale}${STOREFRONT_SHOP_PATH}`;
}

/**
 * @param {string} locale
 * @param {string} worksPathId product id or slug under `/works/`
 */
export function buildStorefrontWorksUrl(locale, worksPathId) {
  const safeLocale =
    locale === DEFAULT_STOREFRONT_LOCALE_ZH_TW
      ? DEFAULT_STOREFRONT_LOCALE_ZH_TW
      : DEFAULT_STOREFRONT_LOCALE_EN;
  const id = worksPathId.replace(/^\/+/, "");
  return `${STOREFRONT_BASE_URL}/${safeLocale}/works/${id}`;
}

export const NX_EVENT_PORTAL_EVENTS_LIVE = `${EVENT_PORTAL_BASE_URL}/zh-TW/events`;

/**
 * Deep link into nx-playground / event portal for a collector id or relative path.
 * @param {string} eventPortalPath path + query (e.g. `/zh-TW/events?collector=nact-tokyo`)
 */
export function buildEventPortalUrl(eventPortalPath) {
  const path = eventPortalPath.startsWith("/")
    ? eventPortalPath
    : `/${eventPortalPath}`;
  return `${EVENT_PORTAL_BASE_URL}${path}`;
}

export const PLINTH_LOT_LIVE = `${STOREFRONT_BASE_URL}/${DEFAULT_STOREFRONT_LOCALE_EN}/lots/lot-1`;

export const PLINTH_AUCTIONS_LIVE = `${STOREFRONT_BASE_URL}/${DEFAULT_STOREFRONT_LOCALE_EN}/auctions`;

export const PLINTH_STOREFRONT_HOME_LIVE = `${STOREFRONT_BASE_URL}/${DEFAULT_STOREFRONT_LOCALE_EN}`;

export const VUE_MOTION_LAB_LIVE =
  "https://tessou56.github.io/vue-motion-sandbox/recipes";

/** @deprecated Use buildStorefrontShopUrl() — `/market` 404s on live storefront. */
export function legacyStorefrontMarketUrlEn() {
  return buildStorefrontShopUrl(DEFAULT_STOREFRONT_LOCALE_EN);
}