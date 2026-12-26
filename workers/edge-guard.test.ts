// @vitest-environment node
import { describe, expect, it } from "vitest";

import {
  anonymousCacheRequest,
  evaluateEdgeGuard,
  isBulkAiCrawler,
  isCrawlTrapUrl,
  isEdgeExemptPath,
  shouldUseAnonymousPageCache,
} from "./edge-guard";

const BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0";

function req(
  path: string,
  userAgent?: string,
  init?: { cookie?: string; method?: string }
): Request {
  const headers = new Headers();
  if (userAgent) headers.set("user-agent", userAgent);
  if (init?.cookie) headers.set("cookie", init.cookie);
  return new Request(`https://ai.example.workers.dev${path}`, {
    method: init?.method ?? "GET",
    headers,
  });
}

describe("edge-guard", () => {
  it("detects GPTBot as bulk AI crawler", () => {
    expect(isBulkAiCrawler("Mozilla/5.0 GPTBot/1.4")).toBe(true);
  });

  it("blocks GPTBot on faceted catalog-search before SSR", () => {
    const decision = evaluateEdgeGuard(
      req("/catalog-search?material=copper", "Mozilla/5.0 GPTBot/1.4")
    );
    expect(decision.action).toBe("block");
    if (decision.action === "block") {
      expect(decision.response.status).toBe(429);
      expect(decision.response.headers.get("X-Robots-Tag")).toBe(
        "noindex, nofollow"
      );
    }
  });

  it("allows GPTBot on robots.txt", () => {
    expect(isEdgeExemptPath("/robots.txt")).toBe(true);
    const decision = evaluateEdgeGuard(
      req("/robots.txt", "Mozilla/5.0 GPTBot/1.4")
    );
    expect(decision).toEqual({ action: "pass" });
  });

  it("exempts the Open Graph image so LinkedInBot can fetch it", () => {
    expect(isEdgeExemptPath("/og-image.png")).toBe(true);
    const decision = evaluateEdgeGuard(
      req("/og-image.png", "LinkedInBot/1.0 (https://www.linkedin.com)")
    );
    expect(decision).toEqual({ action: "pass" });
  });

  it("allows LinkedInBot on the home document", () => {
    const decision = evaluateEdgeGuard(
      req("/", "LinkedInBot/1.0 (https://www.linkedin.com)")
    );
    expect(decision).toEqual({ action: "pass" });
  });

  it("allows normal browser on faceted catalog-search", () => {
    const decision = evaluateEdgeGuard(
      req("/catalog-search?material=copper", BROWSER_UA)
    );
    expect(decision).toEqual({ action: "pass" });
  });

  it("blocks generic crawler on metadata query trap", () => {
    const decision = evaluateEdgeGuard(
      req("/metadata?material=sterling_silver", "Twitterbot/1.0")
    );
    expect(decision.action).toBe("block");
    if (decision.action === "block") {
      expect(decision.response.status).toBe(403);
    }
  });

  it("allows Googlebot on canonical catalog-search without query", () => {
    const decision = evaluateEdgeGuard(
      req("/catalog-search", "Mozilla/5.0 (compatible; Googlebot/2.1)")
    );
    expect(decision).toEqual({ action: "pass" });
  });

  it("flags crawl-trap URLs", () => {
    expect(
      isCrawlTrapUrl(new URL("https://x/catalog-search?material=copper"))
    ).toBe(true);
    expect(isCrawlTrapUrl(new URL("https://x/catalog-search"))).toBe(false);
    expect(isCrawlTrapUrl(new URL("https://x/metadata?q=1"))).toBe(true);
    expect(isCrawlTrapUrl(new URL("https://x/metadata/asset-1"))).toBe(false);
    expect(isCrawlTrapUrl(new URL("https://x/login"))).toBe(true);
  });

  it("anonymous cache only for cookieless canonical GET", () => {
    expect(
      shouldUseAnonymousPageCache(req("/catalog-search", BROWSER_UA))
    ).toBe(true);
    expect(
      shouldUseAnonymousPageCache(
        req("/catalog-search?material=copper", BROWSER_UA)
      )
    ).toBe(false);
    expect(
      shouldUseAnonymousPageCache(
        req("/catalog-search", BROWSER_UA, { cookie: "portal_session=x" })
      )
    ).toBe(false);
    expect(anonymousCacheRequest(req("/metadata", BROWSER_UA))).not.toBeNull();
    expect(
      anonymousCacheRequest(req("/catalog-search?q=1", BROWSER_UA))
    ).toBeNull();
  });
});
