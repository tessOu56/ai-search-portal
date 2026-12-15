import type { LoaderFunctionArgs } from "react-router";

import { listPublicIndexPages } from "~/shared/public-index.server";
import { getOrigin } from "~/shared/seo";
import { SEO_TAGLINE_EN, SITE_AUTHOR, SITE_NAME } from "~/shared/site-brand";

/**
 * GET /llms.txt — public path list for assistants.
 * Chat answers are offline fixtures and must not be treated as indexed truth.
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
    "## Locales",
    `- zh-TW (default): ${origin}/`,
    `- English home: ${origin}/en`,
    `- About (zh-TW): ${origin}/about`,
    `- About (English): ${origin}/en/about`,
    "",
    "## Pages",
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
