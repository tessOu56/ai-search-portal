import type { HreflangEntry } from "~/shared/locale-path";
import {
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  SITE_AUTHOR,
  SITE_NAME,
} from "~/shared/site-brand";

export type SeoMetaInput = {
  title: string;
  description: string;
  canonical: string;
  image?: string;
  imageAlt?: string;
  locale?: string;
  localeAlternates?: string[];
  hreflang?: HreflangEntry[];
  siteName?: string;
  type?: "website" | "article";
};

/** Loader 回傳給 meta 的 SEO 欄位形狀，供 route meta 使用以避免型別斷言 */
export type SeoLoaderData = {
  title: string;
  description: string;
  canonical: string;
  image?: string;
  locale: string;
  localeAlternates?: string[];
  hreflang?: HreflangEntry[];
  structuredData: Record<string, unknown>[];
};

const DEFAULT_SEO: SeoLoaderData = {
  title: SITE_NAME,
  description: "用一句話問資料目錄、權限與 API",
  canonical: "",
  locale: "zh_TW",
  structuredData: [],
};

function toStructuredData(
  raw: unknown,
  fallback: Record<string, unknown>[]
): Record<string, unknown>[] {
  if (!Array.isArray(raw)) return fallback;
  return raw.filter(
    (item): item is Record<string, unknown> =>
      typeof item === "object" && item !== null
  );
}

function stringField(raw: unknown, fallback: string): string {
  return typeof raw === "string" ? raw : fallback;
}

function parseHreflang(raw: unknown): HreflangEntry[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  return raw.filter(
    (x): x is HreflangEntry =>
      typeof x === "object" &&
      x !== null &&
      typeof (x as HreflangEntry).href === "string" &&
      typeof (x as HreflangEntry).hrefLang === "string"
  );
}

/**
 * 從 loader data 取出 SEO 欄位並補預設值，供 meta 使用，避免在 route 內做型別斷言。
 */
// eslint-disable-next-line complexity -- optional image/localeAlternates/hreflang branches
export function getSeoFromLoader(
  data: unknown,
  defaults: Partial<SeoLoaderData> = {}
): SeoLoaderData {
  const d =
    data && typeof data === "object" ? (data as Record<string, unknown>) : null;
  if (!d) return { ...DEFAULT_SEO, ...defaults };
  const imageVal =
    typeof d.image === "string" ? d.image : (defaults.image ?? undefined);
  const localeAlternates = Array.isArray(d.localeAlternates)
    ? d.localeAlternates.filter((x): x is string => typeof x === "string")
    : undefined;
  const hreflang = parseHreflang(d.hreflang);
  return {
    title: stringField(d.title, defaults.title ?? DEFAULT_SEO.title),
    description: stringField(
      d.description,
      defaults.description ?? DEFAULT_SEO.description
    ),
    canonical: stringField(
      d.canonical,
      defaults.canonical ?? DEFAULT_SEO.canonical
    ),
    ...(imageVal !== undefined && { image: imageVal }),
    locale: stringField(d.locale, defaults.locale ?? DEFAULT_SEO.locale),
    structuredData: toStructuredData(
      d.structuredData,
      defaults.structuredData ?? DEFAULT_SEO.structuredData
    ),
    ...(localeAlternates && { localeAlternates }),
    ...(hreflang && { hreflang }),
  };
}

const SCHEMA_ORG_CONTEXT = "https://schema.org";

export type MetaDescriptor =
  | { title: string }
  | { name: string; content: string }
  | { property: string; content: string }
  | { tagName: "link"; rel: string; href: string; hrefLang?: string }
  | { "script:ld+json": Record<string, unknown> };

/**
 * Build origin from request (e.g. https://example.com).
 */
export function getOrigin(request: { url: string }): string {
  const url = new URL(request.url);
  return url.origin;
}

/**
 * Build canonical URL for current request (origin + pathname, no query).
 */
export function getCanonicalUrl(
  request: { url: string },
  pathOverride?: string
): string {
  const url = new URL(request.url);
  const path = pathOverride ?? url.pathname;
  return new URL(path, `${url.origin}/`).toString();
}

/**
 * SEO + AEO meta: title, description, Open Graph, Twitter Card, canonical.
 */
export function buildSeoMeta(input: SeoMetaInput): MetaDescriptor[] {
  const {
    title,
    description,
    canonical,
    image,
    imageAlt,
    locale = "zh_TW",
    localeAlternates = [],
    hreflang = [],
    siteName = SITE_NAME,
    type = "website",
  } = input;
  const ogLocale = locale.replace("-", "_");
  const tags: MetaDescriptor[] = [
    { title },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: canonical },
    { property: "og:type", content: type },
    { property: "og:site_name", content: siteName },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: canonical },
    { property: "og:locale", content: ogLocale },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
  ];
  for (const alt of localeAlternates) {
    tags.push({
      property: "og:locale:alternate",
      content: alt.replace("-", "_"),
    });
  }
  for (const link of hreflang) {
    tags.push({
      tagName: "link",
      rel: "alternate",
      href: link.href,
      hrefLang: link.hrefLang,
    });
  }
  if (image) {
    const alt = imageAlt ?? `${siteName} — ${description}`;
    tags.push(
      { property: "og:image", content: image },
      { property: "og:image:width", content: String(OG_IMAGE_WIDTH) },
      { property: "og:image:height", content: String(OG_IMAGE_HEIGHT) },
      { property: "og:image:alt", content: alt },
      { name: "twitter:image", content: image },
      { name: "twitter:image:alt", content: alt }
    );
  }
  return tags;
}

function authorPerson(): Record<string, unknown> {
  return {
    "@type": "Person",
    name: SITE_AUTHOR.name,
    sameAs: [SITE_AUTHOR.linkedIn, SITE_AUTHOR.github],
  };
}

/**
 * Schema.org WebSite — for home / site-level.
 */
export function buildJsonLdWebSite(
  origin: string,
  name: string,
  description: string,
  options?: { inLanguage?: string | string[] }
): Record<string, unknown> {
  const site: Record<string, unknown> = {
    "@context": SCHEMA_ORG_CONTEXT,
    "@type": "WebSite",
    name,
    description,
    url: origin,
    author: authorPerson(),
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${origin}/?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
  if (options?.inLanguage) site.inLanguage = options.inLanguage;
  return site;
}

/**
 * Schema.org WebApplication — product-level structured data for the portal.
 */
export function buildJsonLdWebApplication(
  origin: string,
  name: string,
  description: string,
  options?: { inLanguage?: string | string[] }
): Record<string, unknown> {
  const app: Record<string, unknown> = {
    "@context": SCHEMA_ORG_CONTEXT,
    "@type": "WebApplication",
    name,
    description,
    url: origin,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    author: authorPerson(),
  };
  if (options?.inLanguage) app.inLanguage = options.inLanguage;
  return app;
}

/** Absolute Open Graph image URL for the current deployment origin. */
export function getDefaultOgImageUrl(origin: string): string {
  return new URL("/og-image.png", `${origin}/`).toString();
}

/**
 * Schema.org WebPage — for any page.
 */
export function buildJsonLdWebPage(
  url: string,
  title: string,
  description: string,
  options?: {
    inLanguage?: string;
    datePublished?: string;
    dateModified?: string;
  }
): Record<string, unknown> {
  const page: Record<string, unknown> = {
    "@context": SCHEMA_ORG_CONTEXT,
    "@type": "WebPage",
    url,
    name: title,
    description,
  };
  if (options?.inLanguage) page.inLanguage = options.inLanguage;
  if (options?.datePublished) page.datePublished = options.datePublished;
  if (options?.dateModified) page.dateModified = options.dateModified;
  return page;
}

/**
 * Schema.org BreadcrumbList — for navigation.
 */
export function buildJsonLdBreadcrumbList(
  origin: string,
  items: Array<{ name: string; path: string }>
): Record<string, unknown> {
  return {
    "@context": SCHEMA_ORG_CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${origin}${item.path}`.replace(/\/+/g, "/"),
    })),
  };
}

/**
 * Schema.org Article — for release note / version page.
 */
export function buildJsonLdArticle(
  url: string,
  title: string,
  description: string,
  datePublished: string,
  options?: { dateModified?: string; inLanguage?: string }
): Record<string, unknown> {
  const article: Record<string, unknown> = {
    "@context": SCHEMA_ORG_CONTEXT,
    "@type": "Article",
    url,
    headline: title,
    description,
    datePublished,
  };
  if (options?.dateModified) article.dateModified = options.dateModified;
  if (options?.inLanguage) article.inLanguage = options.inLanguage;
  return article;
}

/**
 * Schema.org Dataset — public asset detail. Does not claim chat answers are indexed.
 */
export function buildJsonLdDataset(args: {
  url: string;
  name: string;
  description: string;
  identifier: string;
  dateModified?: string;
  creator?: string;
  isAccessibleForFree?: boolean;
}): Record<string, unknown> {
  const dataset: Record<string, unknown> = {
    "@context": SCHEMA_ORG_CONTEXT,
    "@type": "Dataset",
    url: args.url,
    name: args.name,
    description: args.description,
    identifier: args.identifier,
  };
  if (args.dateModified) dataset.dateModified = args.dateModified;
  if (args.creator) {
    dataset.creator = { "@type": "Person", name: args.creator };
  }
  if (args.isAccessibleForFree !== undefined) {
    dataset.isAccessibleForFree = args.isAccessibleForFree;
  }
  return dataset;
}

/**
 * Schema.org FAQPage — short public questions on an asset page.
 */
export function buildJsonLdFaqPage(
  url: string,
  items: Array<{ question: string; answer: string }>
): Record<string, unknown> {
  return {
    "@context": SCHEMA_ORG_CONTEXT,
    "@type": "FAQPage",
    url,
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}
