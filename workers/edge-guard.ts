/** Lightweight crawl / bot guard — must stay sub-millisecond (no SSR). */

export const BULK_AI_CRAWLER_MARKERS = [
  "gptbot",
  "ccbot",
  "bytespider",
  "claudebot",
  "amazonbot",
  "meta-externalagent",
  "diffbot",
  "petalbot",
  "semrushbot",
  "ahrefsbot",
  "mj12bot",
  "dotbot",
  "anthropic-ai",
] as const;

const GENERIC_CRAWLER_RE =
  /bot|crawler|spider|slurp|bingpreview|facebookexternalhit/i;

const SEARCH_ENGINE_BOT_RE = /googlebot|bingbot|duckduckbot|applebot/i;

const ANONYMOUS_CACHE_TTL_SECONDS = 60;

function workersDefaultCache(): Cache | undefined {
  const storage = caches as CacheStorage & { default?: Cache };
  return storage.default;
}

export type EdgeGuardDecision =
  { action: "pass" } | { action: "block"; response: Response };

export function isBulkAiCrawler(userAgent: string): boolean {
  const ua = userAgent.toLowerCase();
  return BULK_AI_CRAWLER_MARKERS.some((marker) => ua.includes(marker));
}

export function isGenericCrawler(userAgent: string): boolean {
  return GENERIC_CRAWLER_RE.test(userAgent);
}

export function isAllowedSearchEngineBot(userAgent: string): boolean {
  return SEARCH_ENGINE_BOT_RE.test(userAgent);
}

export function isEdgeExemptPath(pathname: string): boolean {
  return (
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    pathname === "/llms.txt" ||
    pathname === "/api/site-meta" ||
    pathname === "/og-image.png"
  );
}

/** Faceted / auth URLs that explode combinatorial crawl cost on SSR. */
export function isCrawlTrapUrl(url: URL): boolean {
  const { pathname, search } = url;
  if (pathname === "/login" || pathname.startsWith("/login/")) {
    return true;
  }
  if (
    pathname === "/catalog-search" ||
    pathname.startsWith("/catalog-search/")
  ) {
    return search.length > 0;
  }
  return pathname === "/metadata" && search.length > 0;
}

function blockBulkAiResponse(): Response {
  return new Response(
    "AI crawlers: use /llms.txt and /api/site-meta; faceted URLs are not available.",
    {
      status: 429,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Retry-After": "86400",
        "Cache-Control": "public, max-age=3600",
        "X-Robots-Tag": "noindex, nofollow",
      },
    }
  );
}

function blockCrawlTrapResponse(): Response {
  return new Response("Forbidden", {
    status: 403,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export function evaluateEdgeGuard(request: Request): EdgeGuardDecision {
  const url = new URL(request.url);
  if (request.method !== "GET" && request.method !== "HEAD") {
    return { action: "pass" };
  }

  if (isEdgeExemptPath(url.pathname)) {
    return { action: "pass" };
  }

  const userAgent = request.headers.get("user-agent") ?? "";

  if (isBulkAiCrawler(userAgent)) {
    return { action: "block", response: blockBulkAiResponse() };
  }

  const crawler =
    isGenericCrawler(userAgent) || isAllowedSearchEngineBot(userAgent);

  if (crawler && isCrawlTrapUrl(url)) {
    return { action: "block", response: blockCrawlTrapResponse() };
  }

  return { action: "pass" };
}

const ANONYMOUS_CACHEABLE_PATHS = new Set([
  "/",
  "/metadata",
  "/catalog-search",
]);

export function shouldUseAnonymousPageCache(request: Request): boolean {
  if (request.method !== "GET") return false;
  if (request.headers.has("cookie")) return false;
  const url = new URL(request.url);
  if (url.search.length > 0) return false;
  return ANONYMOUS_CACHEABLE_PATHS.has(url.pathname);
}

export function anonymousCacheRequest(request: Request): Request | null {
  if (!shouldUseAnonymousPageCache(request)) return null;
  return new Request(request.url, { method: "GET" });
}

export async function serveWithAnonymousCache(
  request: Request,
  ctx: ExecutionContext,
  handler: () => Promise<Response>
): Promise<Response> {
  const cacheRequest = anonymousCacheRequest(request);
  const cache = workersDefaultCache();
  if (!cacheRequest || !cache) {
    return handler();
  }

  const cached = await cache.match(cacheRequest);
  if (cached) return cached;

  const response = await handler();
  const contentType = response.headers.get("content-type") ?? "";
  if (
    response.ok &&
    request.method === "GET" &&
    contentType.includes("text/html")
  ) {
    const headers = new Headers(response.headers);
    headers.set(
      "Cache-Control",
      `public, max-age=${ANONYMOUS_CACHE_TTL_SECONDS}`
    );
    const toCache = new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
    ctx.waitUntil(cache.put(cacheRequest, toCache.clone()));
    return toCache;
  }
  return response;
}
