import type { LoaderFunctionArgs } from "react-router";

import { hreflangEntriesForMarketingPath } from "~/shared/locale-path";
import { listPublicIndexPages } from "~/shared/public-index.server";
import { getOrigin } from "~/shared/seo";

const XML_HEADER = '<?xml version="1.0" encoding="UTF-8"?>';
const URLSET_OPEN =
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">';
const URLSET_END = "</urlset>";

const HREFLANG_PATHS = new Set(["/", "/en", "/about", "/en/about"]);

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function urlEntry(
  base: string,
  path: string,
  lastmod?: string,
  alternates?: ReturnType<typeof hreflangEntriesForMarketingPath>
): string {
  const loc = new URL(path, `${base}/`).toString();
  const lastmodTag = lastmod ? `<lastmod>${lastmod}</lastmod>` : "";
  const altTags =
    alternates
      ?.map(
        (alt) =>
          `<xhtml:link rel="alternate" hreflang="${escapeXml(alt.hrefLang)}" href="${escapeXml(alt.href)}"/>`
      )
      .join("") ?? "";
  return `<url><loc>${escapeXml(loc)}</loc>${lastmodTag}${altTags}</url>`;
}

export function loader({ request }: LoaderFunctionArgs) {
  const base = getOrigin(request);
  const pages = listPublicIndexPages();
  const urls = pages.map((page) =>
    urlEntry(
      base,
      page.path,
      page.lastmod,
      HREFLANG_PATHS.has(page.path)
        ? hreflangEntriesForMarketingPath(base, page.path)
        : undefined
    )
  );
  const body = XML_HEADER + URLSET_OPEN + urls.join("") + URLSET_END;

  return new Response(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
