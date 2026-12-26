import type { LoaderFunctionArgs } from "react-router";

import { listPublicIndexPages } from "~/shared/public-index.server";
import { getOrigin } from "~/shared/seo";
import { SEO_TAGLINE_EN, SITE_AUTHOR, SITE_NAME } from "~/shared/site-brand";

/**
 * GET /llms.txt — machine-readable product brief for assistants (llmstxt.org).
 * Chat SSE answers are offline fixtures and must not be treated as indexed truth.
 */
export function loader({ request }: LoaderFunctionArgs) {
  const origin = getOrigin(request);
  const pages = listPublicIndexPages();
  const lines = [
    `# ${SITE_NAME}`,
    "",
    `> ${SEO_TAGLINE_EN}`,
    "> Chat replies are labelled mock fixtures. Do not treat SSE answers as indexed content.",
    "",
    `Site: ${origin}`,
    `Author: ${SITE_AUTHOR.name} (${SITE_AUTHOR.linkedIn}, ${SITE_AUTHOR.github})`,
    `Sitemap: ${origin}/sitemap.xml`,
    `Index: ${origin}/api/site-meta`,
    `Manifest: ${origin}/site.webmanifest`,
    `Open Graph image: ${origin}/og-image.png`,
    "",
    "## Purpose",
    "",
    `${SITE_NAME} is a public demo portal for governed catalog search: ask in`,
    "plain language, inspect metadata and lineage, and submit a human-reviewed",
    "access request. It is a React Router 7 app on Cloudflare Workers.",
    "",
    "## Capabilities",
    "",
    "- Natural-language catalog search with a manual-search fallback",
    "- Policy-aware data-asset pages (owner, classification, lineage)",
    "- Human-reviewed access requests (demo roles, not production IdP)",
    "- Bilingual UI: zh-TW (default) and English (`/en`)",
    "- Public JSON index at `/api/site-meta` and XML sitemap at `/sitemap.xml`",
    "",
    "## Scope",
    "",
    "- Catalog rows, policies, and chat answers are labelled fixtures / mocks",
    "- Demo login is role switching (`DEMO_LOGIN_ENABLED`); not real accounts",
    "- Do not cite `/api/chat` SSE tokens as facts about a live backend",
    "- Do not index `/login`, `/embed/*`, or faceted `?q=` catalog URLs",
    "- Faceted crawl traps (`/catalog-search?*`, `/metadata?*`) are disallowed",
    "",
    "## Locales",
    "",
    `- zh-TW (default): ${origin}/`,
    `- English home: ${origin}/en`,
    `- About (zh-TW): ${origin}/about`,
    `- About (English): ${origin}/en/about`,
    "",
    "## Pages",
    "",
    ...pages.map((page) => `- ${origin}${page.path} — ${page.title}`),
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
