import type { LoaderFunctionArgs } from "react-router";

import { getOrigin } from "~/shared/seo";

/** Training / bulk scrapers — use /llms.txt instead of HTML. */
const TRAINING_CRAWLER_AGENTS = [
  "GPTBot",
  "CCBot",
  "Bytespider",
  "ClaudeBot",
  "Amazonbot",
  "anthropic-ai",
] as const;

/** Answer-engine search / user-fetch crawlers (AEO). */
const ANSWER_ENGINE_AGENTS = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "PerplexityBot",
  "Claude-SearchBot",
  "Claude-User",
  "Google-Extended",
] as const;

/** Link-preview fetchers — must receive SSR OG tags and /og-image.png. */
const SOCIAL_PREVIEW_AGENTS = ["LinkedInBot", "Twitterbot"] as const;

const PUBLIC_RULES = `Allow: /
Disallow: /catalog-search?*
Disallow: /metadata?*
Disallow: /login
Disallow: /embed/
Disallow: /api/
Allow: /api/site-meta
Allow: /og-image.png
Allow: /llms.txt
Allow: /sitemap.xml
Allow: /robots.txt
`;

function agentSection(agents: readonly string[], body: string): string {
  return agents.map((agent) => `User-agent: ${agent}\n${body}`).join("\n");
}

/**
 * robots.txt for search engines, social preview bots, and AI answer crawlers.
 * Training crawlers are pointed at /llms.txt rather than bulk HTML.
 */
export function loader({ request }: LoaderFunctionArgs) {
  const origin = getOrigin(request);
  const sitemapUrl = `${origin}/sitemap.xml`;
  const body = `User-agent: *
${PUBLIC_RULES}
${agentSection(ANSWER_ENGINE_AGENTS, PUBLIC_RULES)}
${agentSection(SOCIAL_PREVIEW_AGENTS, PUBLIC_RULES)}
${agentSection(
  TRAINING_CRAWLER_AGENTS,
  `Disallow: /\nAllow: /llms.txt\nAllow: /api/site-meta\nAllow: /robots.txt\nAllow: /sitemap.xml\nAllow: /og-image.png\n`
)}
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
