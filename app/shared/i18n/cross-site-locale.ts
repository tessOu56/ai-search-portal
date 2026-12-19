import type { Locale } from "./server";

const SUPPORTED = new Set<Locale>(["zh-TW", "en"]);

function normalizeLocaleToken(raw: string | null | undefined): Locale | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed === "zh" || trimmed === "zh-TW" || trimmed === "zh-Hant") {
    return "zh-TW";
  }
  if (trimmed === "en" || trimmed.startsWith("en-")) {
    return "en";
  }
  return SUPPORTED.has(trimmed as Locale) ? (trimmed as Locale) : null;
}

/**
 * Cross-app locale handoff from nx-playground / storefront query params.
 * Accepts `eventLocale`, `lang`, or `locale` (zh-TW | en).
 */
export function parseCrossSiteLocaleFromSearchParams(
  searchParams: URLSearchParams
): Locale | null {
  for (const key of ["eventLocale", "lang", "locale"] as const) {
    const parsed = normalizeLocaleToken(searchParams.get(key));
    if (parsed) return parsed;
  }
  return null;
}

export function hasExplicitLocaleCookie(cookieHeader: string | null): boolean {
  if (!cookieHeader) return false;
  return /(?:^|;\s*)locale=/.test(cookieHeader);
}
