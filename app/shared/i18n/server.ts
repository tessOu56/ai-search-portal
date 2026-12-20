import { createCookie } from "react-router";

import { localeForMarketingPath } from "~/shared/locale-path";

import {
  hasExplicitLocaleCookie,
  parseCrossSiteLocaleFromSearchParams,
} from "./cross-site-locale";

const LOCALE_COOKIE = "locale";
const DEFAULT_LOCALE = "zh-TW";
const SUPPORTED_LOCALES = ["zh-TW", "en"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const localeCookie = createCookie(LOCALE_COOKIE, {
  maxAge: 60 * 60 * 24 * 365,
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  secure: import.meta.env.PROD,
});

type RequestLike = {
  headers: { get(name: string): string | null };
  url?: string;
};

export async function readLocaleCookie(
  cookieHeader: string | null
): Promise<Locale | null> {
  const cookie: unknown = await localeCookie.parse(cookieHeader);
  if (
    typeof cookie === "string" &&
    SUPPORTED_LOCALES.includes(cookie as Locale)
  ) {
    return cookie as Locale;
  }
  return null;
}

function localeFromLanguageTag(tag: string): Locale | undefined {
  const normalized = tag.trim().toLowerCase();
  if (!normalized || normalized === "*") return undefined;
  if (normalized === "zh" || normalized.startsWith("zh-")) return "zh-TW";
  if (normalized === "en" || normalized.startsWith("en-")) return "en";
  return undefined;
}

function resolveAcceptLanguageLocale(request: RequestLike): Locale | undefined {
  const accept = request.headers.get("Accept-Language") ?? "";
  if (!accept.trim()) return undefined;
  const ranked = accept
    .split(",")
    .map((part) => {
      const [rawTag, ...params] = part.trim().split(";");
      const qParam = params.find((param) => param.trim().startsWith("q="));
      const q = qParam ? Number(qParam.trim().slice(2)) : 1;
      return {
        tag: rawTag ?? "",
        q: Number.isFinite(q) ? q : 0,
      };
    })
    .filter((part) => part.tag && part.q > 0)
    .sort((a, b) => b.q - a.q);
  for (const part of ranked) {
    const locale = localeFromLanguageTag(part.tag);
    if (locale) return locale;
  }
  return undefined;
}

export async function getLocale(request: RequestLike): Promise<Locale> {
  if (request.url) {
    const url = new URL(request.url);
    const fromPath = localeForMarketingPath(url.pathname);
    if (fromPath) return fromPath;

    const cookieHeader = request.headers.get("Cookie");
    const cookieLocale = await readLocaleCookie(cookieHeader);
    if (cookieLocale) return cookieLocale;

    if (!hasExplicitLocaleCookie(cookieHeader)) {
      const fromCrossSite = parseCrossSiteLocaleFromSearchParams(
        url.searchParams
      );
      if (fromCrossSite) return fromCrossSite;
    }
  } else {
    const cookieLocale = await readLocaleCookie(request.headers.get("Cookie"));
    if (cookieLocale) return cookieLocale;
  }
  return resolveAcceptLanguageLocale(request) ?? DEFAULT_LOCALE;
}

type Translations = Record<string, string>;

const TRANSLATION_MODULES = (
  import.meta as ImportMeta & {
    glob: (
      pattern: string,
      options: { eager: boolean; import: string }
    ) => Record<string, unknown>;
  }
).glob("./translations/*.json", {
  eager: true,
  import: "default",
}) as Record<string, Translations>;

function localeFromKey(key: string): Locale | null {
  const file = key.split(/[/\\]/).pop() ?? "";
  const code = file.replace(/\.json$/i, "");
  return SUPPORTED_LOCALES.includes(code as Locale) ? (code as Locale) : null;
}

function loadTranslations(locale: Locale): Translations {
  for (const [key, mod] of Object.entries(TRANSLATION_MODULES)) {
    if (localeFromKey(key) === locale) {
      return mod;
    }
  }
  return {};
}

export function getTranslations(locale: Locale): Translations {
  return loadTranslations(locale);
}

export function t(
  translations: Translations,
  key: string,
  vars?: Record<string, string>
): string {
  let value = translations[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      value = value.replace(new RegExp(`\\{${k}\\}`, "g"), v);
    }
  }
  return value;
}
