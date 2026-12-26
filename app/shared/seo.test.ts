import { describe, expect, it } from "vitest";

import {
  buildJsonLdBreadcrumbList,
  buildJsonLdWebApplication,
  buildSeoMeta,
  getCanonicalUrl,
  getDefaultOgImageUrl,
  getOrigin,
  seoMetaFromLoader,
} from "./seo";
import { SITE_NAME } from "./site-brand";
import { getSiteOrigin } from "./siteorigin";

const DESCRIPTION = "Ask the catalog.";
const HOME = `${getSiteOrigin()}/`;
const OG_PNG = `${getSiteOrigin()}/og-image.png`;

function metaContent(
  tags: ReturnType<typeof buildSeoMeta>,
  key: string
): string | undefined {
  for (const tag of tags) {
    if ("property" in tag && tag.property === key) return tag.content;
    if ("name" in tag && tag.name === key) return tag.content;
    if ("title" in tag && key === "title") return tag.title;
    if ("tagName" in tag && tag.rel === key) return tag.href;
  }
  return undefined;
}

describe("seo helpers", () => {
  it("uses the configured site origin, not request Host", () => {
    const request = { url: "http://127.0.0.1:5173/catalog-search?q=orders" };
    expect(getOrigin(request)).toBe(getSiteOrigin());
    expect(getCanonicalUrl(request)).toBe(`${getSiteOrigin()}/catalog-search`);
    expect(getDefaultOgImageUrl()).toBe(OG_PNG);
  });

  it("emits crawler-complete Open Graph and Twitter tags with an absolute PNG", () => {
    const tags = buildSeoMeta({
      title: SITE_NAME,
      description: DESCRIPTION,
      canonical: HOME,
      locale: "zh_TW",
    });
    expect(metaContent(tags, "title")).toBe(SITE_NAME);
    expect(metaContent(tags, "description")).toBe(DESCRIPTION);
    expect(metaContent(tags, "canonical")).toBe(HOME);
    expect(metaContent(tags, "og:type")).toBe("website");
    expect(metaContent(tags, "og:site_name")).toBe(SITE_NAME);
    expect(metaContent(tags, "og:title")).toBe(SITE_NAME);
    expect(metaContent(tags, "og:description")).toBe(DESCRIPTION);
    expect(metaContent(tags, "og:url")).toBe(HOME);
    expect(metaContent(tags, "og:locale")).toBe("zh_TW");
    expect(metaContent(tags, "og:image")).toBe(OG_PNG);
    expect(metaContent(tags, "og:image:secure_url")).toBe(OG_PNG);
    expect(metaContent(tags, "og:image:type")).toBe("image/png");
    expect(metaContent(tags, "og:image:width")).toBe("1200");
    expect(metaContent(tags, "og:image:height")).toBe("630");
    expect(metaContent(tags, "twitter:card")).toBe("summary_large_image");
    expect(metaContent(tags, "twitter:image")).toBe(OG_PNG);
  });

  it("does not collapse https:// when building breadcrumb item URLs", () => {
    const list = buildJsonLdBreadcrumbList(getSiteOrigin(), [
      { name: "Home", path: "/" },
      { name: "Catalog", path: "/catalog-search" },
    ]);
    const items = list.itemListElement as Array<{ item: string }>;
    expect(items[0]?.item).toBe(HOME);
    expect(items[1]?.item).toBe(`${getSiteOrigin()}/catalog-search`);
    expect(
      items[0]?.item.startsWith("https:/") &&
        !items[0]?.item.startsWith("https://")
    ).toBe(false);
  });

  it("marks the product as a free WebApplication and SoftwareApplication without ratings", () => {
    const app = buildJsonLdWebApplication(
      getSiteOrigin(),
      SITE_NAME,
      DESCRIPTION
    );
    expect(app["@type"]).toEqual(["WebApplication", "SoftwareApplication"]);
    expect(app.isAccessibleForFree).toBe(true);
    expect(app.aggregateRating).toBeUndefined();
    expect(app.offers).toBeUndefined();
  });

  it("attaches JSON-LD from loader data", () => {
    const tags = seoMetaFromLoader({
      title: "Insights",
      description: "Demo charts.",
      canonical: `${getSiteOrigin()}/insights`,
      locale: "en_US",
      structuredData: [
        { "@type": "WebPage", url: `${getSiteOrigin()}/insights` },
      ],
    });
    const jsonLd = tags.filter(
      (tag): tag is { "script:ld+json": Record<string, unknown> } =>
        "script:ld+json" in tag
    );
    expect(jsonLd).toHaveLength(1);
    expect(jsonLd[0]?.["script:ld+json"]["@type"]).toBe("WebPage");
  });
});
