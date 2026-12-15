import type { Locale } from "~/shared/i18n";
import { getTranslations, t } from "~/shared/i18n/server";
import { hreflangEntriesForMarketingPath } from "~/shared/locale-path";
import {
  buildJsonLdWebApplication,
  buildJsonLdWebPage,
  buildJsonLdWebSite,
  getCanonicalUrl,
  getDefaultOgImageUrl,
  getOrigin,
} from "~/shared/seo";
import { SEO_TAGLINE_EN, SEO_TAGLINE_ZH, SITE_NAME } from "~/shared/site-brand";

type RequestLike = { url: string };

export type HomeSeoBundle = {
  title: string;
  description: string;
  canonical: string;
  image: string;
  locale: string;
  localeAlternates: string[];
  hreflang: ReturnType<typeof hreflangEntriesForMarketingPath>;
  structuredData: Record<string, unknown>[];
};

function pageTitle(suffix?: string): string {
  return suffix ? `${suffix} · ${SITE_NAME}` : SITE_NAME;
}

export function buildMarketingSeo(
  request: RequestLike,
  options: {
    locale: Locale;
    pathname: string;
    pageTitleSuffix?: string;
    pageDescription?: string;
  }
): HomeSeoBundle {
  const translations = getTranslations(options.locale);
  const origin = getOrigin(request);
  const canonical = getCanonicalUrl(request, options.pathname);
  const description =
    options.pageDescription ??
    (options.locale === "en"
      ? t(translations, "app.description") || SEO_TAGLINE_EN
      : t(translations, "app.description") || SEO_TAGLINE_ZH);
  const title = pageTitle(options.pageTitleSuffix);
  const image = getDefaultOgImageUrl(origin);
  const ogLocale = options.locale.replace("-", "_");
  const localeAlternates = options.locale === "en" ? ["zh_TW"] : ["en_US"];
  const hreflang = hreflangEntriesForMarketingPath(origin, options.pathname);
  const inLanguage = options.locale === "en" ? "en" : "zh-TW";
  const schemaDescription =
    options.locale === "en" ? SEO_TAGLINE_EN : SEO_TAGLINE_ZH;
  const structuredData = [
    buildJsonLdWebSite(origin, SITE_NAME, schemaDescription, {
      inLanguage: ["zh-TW", "en"],
    }),
    buildJsonLdWebApplication(origin, SITE_NAME, schemaDescription, {
      inLanguage: ["zh-TW", "en"],
    }),
    buildJsonLdWebPage(canonical, title, description, { inLanguage }),
  ];
  return {
    title,
    description,
    canonical,
    image,
    locale: ogLocale,
    localeAlternates,
    hreflang,
    structuredData,
  };
}
