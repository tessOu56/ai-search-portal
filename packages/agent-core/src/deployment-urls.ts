/**
 * Env-backed deployment URLs — mirror `config/deployment-urls.mjs`.
 * agent-core cannot import repo-root .mjs; keep env names and defaults aligned.
 */

function stripTrailingSlash(value: string): string {
  let out = value;
  while (out.length > 1 && out.endsWith("/")) {
    out = out.slice(0, -1);
  }
  return out;
}

function trimEnv(value: string | undefined): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export const AI_SEARCH_BASE_URL = stripTrailingSlash(
  trimEnv(process.env.AI_SEARCH_BASE_URL) ??
    trimEnv(process.env.PUBLIC_AI_SEARCH_BASE_URL) ??
    "https://ai.tess-portfolio.workers.dev"
);

export const STOREFRONT_BASE_URL = stripTrailingSlash(
  trimEnv(process.env.STOREFRONT_BASE_URL) ??
    trimEnv(process.env.PUBLIC_STOREFRONT_BASE_URL) ??
    "https://metalcraft-storefront-eta.vercel.app"
);

export const EVENT_PORTAL_BASE_URL = stripTrailingSlash(
  trimEnv(process.env.EVENT_PORTAL_BASE_URL) ??
    trimEnv(process.env.PUBLIC_EVENT_PORTAL_BASE_URL) ??
    "https://nx-event-portal.vercel.app"
);

export const DEFAULT_STOREFRONT_LOCALE_EN = "en";
