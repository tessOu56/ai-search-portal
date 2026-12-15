import type { Locale } from "~/shared/i18n";

function normalizePath(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }
  return pathname || "/";
}

/** Map a locale-aware marketing path to the same page in another locale. */
export function localizedMarketingPath(
  pathname: string,
  locale: Locale
): string {
  const path = normalizePath(pathname);
  if (path === "/") return locale === "en" ? "/en" : "/";
  if (path === "/about") return locale === "en" ? "/en/about" : "/about";
  if (path === "/en") return locale === "zh-TW" ? "/" : "/en";
  if (path === "/en/about") return locale === "zh-TW" ? "/about" : "/en/about";
  return path;
}

export type HreflangEntry = {
  hrefLang: "zh-TW" | "en" | "x-default";
  href: string;
};

export function hreflangEntriesForMarketingPath(
  origin: string,
  pathname: string
): HreflangEntry[] {
  const path = normalizePath(pathname);
  const zh = new URL(
    localizedMarketingPath(path, "zh-TW"),
    `${origin}/`
  ).toString();
  const en = new URL(
    localizedMarketingPath(path, "en"),
    `${origin}/`
  ).toString();
  return [
    { hrefLang: "zh-TW", href: zh },
    { hrefLang: "en", href: en },
    { hrefLang: "x-default", href: zh },
  ];
}

export function isEnglishMarketingPath(pathname: string): boolean {
  const path = normalizePath(pathname);
  return path === "/en" || path.startsWith("/en/");
}

/** Default-locale marketing URLs (Traditional Chinese). */
export function isChineseMarketingPath(pathname: string): boolean {
  const path = normalizePath(pathname);
  return path === "/" || path === "/about";
}

/**
 * Locale for marketing URLs is determined by path prefix, not cookie.
 */
export function localeForMarketingPath(pathname: string): Locale | null {
  if (isEnglishMarketingPath(pathname)) return "en";
  if (isChineseMarketingPath(pathname)) return "zh-TW";
  return null;
}
