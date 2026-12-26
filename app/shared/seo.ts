import type { HreflangEntry } from "~/shared/locale-path";
import {
  OG_IMAGE_HEIGHT,
  OG_IMAGE_PATH,
  OG_IMAGE_WIDTH,
  SEO_TAGLINE_ZH,
  SITE_AUTHOR,
  SITE_NAME,
} from "~/shared/site-brand";
import { absoluteUrl, getSiteOrigin } from "~/shared/siteorigin";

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
  structuredData?: Record<string, unknown>[];
  robots?: string;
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
  description: SEO_TAGLINE_ZH,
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

export type MetaDescriptor =
  | { title: string }
  | { name: string; content: string }
  | { property: string; content: string }
  | { tagName: "link"; rel: string; href: string; hrefLang?: string }
  | { "script:ld+json": Record<string, unknown> };

/**
 * Canonical public origin for SEO/AEO (configured site origin, not Host).
 * `request` is accepted so existing loaders keep compiling; it is not read.
 */
export function getOrigin(_request?: { url: string }): string {
  return getSiteOrigin();
}

/**
 * Build canonical URL for the current path on the configured public origin
 * (pathname only — query strings are never canonical).
 */
export function getCanonicalUrl(
  request: { url: string },
  pathOverride?: string
): string {
  const url = new URL(request.url);
  const path = pathOverride ?? url.pathname;
  return absoluteUrl(path);
}

/** Absolute Open Graph image URL for the canonical public origin. */
export function getDefaultOgImageUrl(origin: string = getSiteOrigin()): string {
  return new URL(OG_IMAGE_PATH, `${origin}/`).toString();
}

/**
 * SEO + AEO meta: title, description, Open Graph, Twitter Card, canonical.
 * Always emits an absolute `og:image` (defaults to `/og-image.png`).
 */
export function buildSeoMeta(input: SeoMetaInput): MetaDescriptor[] {
  const {
    title,
    description,
    canonical,
    imageAlt,
    locale = "zh_TW",
    localeAlternates = [],
    hreflang = [],
    siteName = SITE_NAME,
    type = "website",
  } = input;
  const image = input.image ?? getDefaultOgImageUrl();
  const ogLocale = locale.replace("-", "_");
  const alt = imageAlt ?? `${siteName} — ${description}`;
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
    { property: "og:image", content: image },
    { property: "og:image:secure_url", content: image },
    { property: "og:image:type", content: "image/png" },
    { property: "og:image:width", content: String(OG_IMAGE_WIDTH) },
    { property: "og:image:height", content: String(OG_IMAGE_HEIGHT) },
    { property: "og:image:alt", content: alt },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: image },
    { name: "twitter:image:alt", content: alt },
  ];
  for (const altLocale of localeAlternates) {
    tags.push({
      property: "og:locale:alternate",
      content: altLocale.replace("-", "_"),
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
  if (input.robots) {
    tags.push({ name: "robots", content: input.robots });
  }
  for (const obj of input.structuredData ?? []) {
    tags.push({ "script:ld+json": obj });
  }
  return tags;
}

/**
 * Route `meta` helper: map loader SEO fields (plus optional robots) to tags.
 */
export function seoMetaFromLoader(
  data: unknown,
  options: {
    defaults?: Partial<SeoLoaderData>;
    type?: "website" | "article";
    robots?: string;
    imageAlt?: string;
  } = {}
): MetaDescriptor[] {
  const seo = getSeoFromLoader(data, options.defaults);
  return buildSeoMeta({
    title: seo.title,
    description: seo.description || seo.title,
    canonical: seo.canonical,
    image: seo.image,
    imageAlt: options.imageAlt,
    locale: seo.locale,
    localeAlternates: seo.localeAlternates ?? [],
    hreflang: seo.hreflang ?? [],
    type: options.type,
    structuredData: seo.structuredData,
    robots: options.robots,
  });
}

function authorPerson(): Record<string, unknown> {
  return {
    "@type": "Person",
    name: SITE_AUTHOR.name,
    sameAs: [SITE_AUTHOR.linkedIn, SITE_AUTHOR.github],
  };
}

const SCHEMA_ORG_CONTEXT = "https://schema.org";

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
    image: getDefaultOgImageUrl(origin),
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
 * Schema.org WebApplication + SoftwareApplication — product-level structured data.
 * No aggregateRating, review, or invented metrics.
 */
export function buildJsonLdWebApplication(
  origin: string,
  name: string,
  description: string,
  options?: { inLanguage?: string | string[] }
): Record<string, unknown> {
  const app: Record<string, unknown> = {
    "@context": SCHEMA_ORG_CONTEXT,
    "@type": ["WebApplication", "SoftwareApplication"],
    name,
    description,
    url: origin,
    image: getDefaultOgImageUrl(origin),
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    isAccessibleForFree: true,
    author: authorPerson(),
  };
  if (options?.inLanguage) app.inLanguage = options.inLanguage;
  return app;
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
      item: new URL(item.path, `${origin}/`).toString(),
    })),
  };
}

export function pageStructuredData(args: {
  canonical: string;
  title: string;
  description: string;
  locale: string;
  breadcrumbs: Array<{ name: string; path: string }>;
}): Record<string, unknown>[] {
  const inLanguage = args.locale.includes("_")
    ? args.locale.replace("_", "-")
    : args.locale;
  return [
    buildJsonLdWebPage(args.canonical, args.title, args.description, {
      inLanguage,
    }),
    buildJsonLdBreadcrumbList(getSiteOrigin(), args.breadcrumbs),
  ];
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
