import type { LoaderFunctionArgs } from "react-router";

import { getOrigin } from "~/shared/seo";

const AI_CRAWLER_AGENTS = [
  "GPTBot",
  "CCBot",
  "Bytespider",
  "ClaudeBot",
  "Amazonbot",
  "anthropic-ai",
] as const;

function aiCrawlerSection(): string {
  return AI_CRAWLER_AGENTS.map((agent) => {
    return `User-agent: ${agent}
Disallow: /
Allow: /llms.txt
Allow: /api/site-meta
`;
  }).join("\n");
}

/**
 * robots.txt for crawlers and AI — canonical pages allowed; faceted traps disallowed.
 */
export function loader({ request }: LoaderFunctionArgs) {
  const origin = getOrigin(request);
  const sitemapUrl = `${origin}/sitemap.xml`;
  const body = `User-agent: *
Allow: /
Disallow: /catalog-search?*
Disallow: /metadata?*
Disallow: /login
Disallow: /api/
Allow: /api/site-meta

${aiCrawlerSection()}
# JSON index for crawlers / AI: GET ${origin}/api/site-meta
# Path list: ${origin}/llms.txt
Sitemap: ${sitemapUrl}
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
