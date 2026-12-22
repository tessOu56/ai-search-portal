export const ASK_HOME = "/";
export const OVERVIEW_HOME = "/?view=dashboard";
export const ASK_HOME_EN = "/en";
export const OVERVIEW_HOME_EN = "/en?view=dashboard";
export const LAST_OVERVIEW_STORAGE_KEY = "portal-last-overview";
export const ASK_HOME_RESET_EVENT = "portal:ask-home-reset";

export type WorkspaceMode = "ask" | "overview";
export type WorkspaceLocale = "zh-TW" | "en";

export type SearchParamsLike = {
  get: (key: string) => string | null;
};

export function isAskHomePath(pathname: string): boolean {
  return pathname === "/" || pathname === "/en";
}

export function askHomeHref(locale: WorkspaceLocale = "zh-TW"): string {
  return locale === "en" ? ASK_HOME_EN : ASK_HOME;
}

export function overviewHomeHref(locale: WorkspaceLocale = "zh-TW"): string {
  return locale === "en" ? OVERVIEW_HOME_EN : OVERVIEW_HOME;
}

/** Keep Ask/Overview home returns on the page language. Deep paths stay as stored. */
export function localizeOverviewReturnHref(
  href: string,
  locale: WorkspaceLocale
): string {
  if (!href.startsWith("/") || href.startsWith("//") || href.includes("://")) {
    return overviewHomeHref(locale);
  }
  try {
    const url = new URL(href, "http://portal.local");
    if (!isAskHomePath(url.pathname)) return `${url.pathname}${url.search}`;
    const view = url.searchParams.get("view");
    if (view === "dashboard" || view === "saas") {
      url.searchParams.set("view", view);
      return `${askHomeHref(locale)}${url.search}`;
    }
    return overviewHomeHref(locale);
  } catch {
    return overviewHomeHref(locale);
  }
}

export function workspaceModeFromLocation(
  pathname: string,
  searchParams: SearchParamsLike
): WorkspaceMode {
  if (!isAskHomePath(pathname)) return "overview";
  const view = searchParams.get("view");
  if (view === "dashboard" || view === "saas") return "overview";
  return "ask";
}

export function brandHref(
  mode: WorkspaceMode,
  locale: WorkspaceLocale = "zh-TW"
): string {
  return mode === "overview" ? overviewHomeHref(locale) : askHomeHref(locale);
}

export function serializeOverviewHref(
  pathname: string,
  search: string
): string {
  if (isAskHomePath(pathname)) {
    return overviewHomeHref(pathname === "/en" ? "en" : "zh-TW");
  }
  return `${pathname}${search}`;
}

export function parseStoredOverviewPath(raw: string | null): string {
  if (!raw) return OVERVIEW_HOME;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("://")) {
    return OVERVIEW_HOME;
  }
  try {
    const url = new URL(raw, "http://portal.local");
    if (isAskHomePath(url.pathname)) {
      const view = url.searchParams.get("view");
      const locale = url.pathname === "/en" ? "en" : "zh-TW";
      if (view === "dashboard" || view === "saas") {
        return overviewHomeHref(locale);
      }
      return overviewHomeHref(locale);
    }
    return `${url.pathname}${url.search}`;
  } catch {
    return OVERVIEW_HOME;
  }
}

export function readLastOverviewPath(): string {
  if (typeof sessionStorage === "undefined") return OVERVIEW_HOME;
  try {
    return parseStoredOverviewPath(
      sessionStorage.getItem(LAST_OVERVIEW_STORAGE_KEY)
    );
  } catch {
    return OVERVIEW_HOME;
  }
}

export function writeLastOverviewPath(pathname: string, search: string): void {
  if (typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.setItem(
      LAST_OVERVIEW_STORAGE_KEY,
      parseStoredOverviewPath(serializeOverviewHref(pathname, search))
    );
  } catch {
    // Private mode / quota — keep navigating without memory.
  }
}

export function rememberOverviewLocation(
  pathname: string,
  search: string,
  searchParams: SearchParamsLike
): void {
  if (workspaceModeFromLocation(pathname, searchParams) !== "overview") return;
  writeLastOverviewPath(pathname, search);
}

export function nextLastOverviewHref(
  mode: WorkspaceMode,
  pathname: string,
  search: string,
  previous: string
): string {
  if (mode === "overview") {
    return serializeOverviewHref(pathname, search);
  }
  return parseStoredOverviewPath(previous);
}

export function overviewSwitchHref(
  mode: WorkspaceMode,
  pathname: string,
  search: string
): string {
  return nextLastOverviewHref(mode, pathname, search, readLastOverviewPath());
}

export function emitAskHomeReset(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(ASK_HOME_RESET_EVENT));
}

export function canGoBackFromHistory(): boolean {
  if (typeof window === "undefined") return false;
  const idx = (window.history.state as { idx?: number } | null | undefined)
    ?.idx;
  if (typeof idx === "number") return idx > 0;
  return window.history.length > 1;
}

export function backFallbackHref(
  crumbs: Array<{ to: string }> | undefined
): string {
  const parent = crumbs?.at(-1)?.to;
  if (!parent || parent === ASK_HOME || parent === ASK_HOME_EN) {
    return parent === ASK_HOME_EN ? OVERVIEW_HOME_EN : OVERVIEW_HOME;
  }
  return parent;
}
