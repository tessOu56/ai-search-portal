// @vitest-environment node
import type { LoaderFunctionArgs } from "react-router";
import { describe, expect, it } from "vitest";

import { loader as llmsLoader } from "~/routes/llms[.]txt";
import { loader as robotsLoader } from "~/routes/robots[.]txt";
import { loader as sitemapLoader } from "~/routes/sitemap[.]xml";
import { getSiteOrigin } from "~/shared/siteorigin";

function args(path: string): LoaderFunctionArgs {
  return {
    request: new Request(`http://127.0.0.1:5173${path}`),
    params: {},
    context: {},
  } as LoaderFunctionArgs;
}

describe("SEO discovery documents", () => {
  it("serves robots.txt that allows search + answer engines and lists the sitemap", async () => {
    const response = robotsLoader(args("/robots.txt"));
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe(
      "text/plain; charset=utf-8"
    );
    const body = await response.text();
    expect(body).toContain(`Sitemap: ${getSiteOrigin()}/sitemap.xml`);
    expect(body).toContain("User-agent: OAI-SearchBot");
    expect(body).toContain("User-agent: PerplexityBot");
    expect(body).toContain("User-agent: Claude-SearchBot");
    expect(body).toContain("User-agent: LinkedInBot");
    expect(body).toContain("User-agent: GPTBot");
    expect(body).toMatch(/User-agent: GPTBot\nDisallow: \//);
    expect(body).toContain("Allow: /og-image.png");
    expect(body).not.toContain("http://127.0.0.1");
  });

  it("serves sitemap.xml with canonical production URLs", async () => {
    const response = sitemapLoader(args("/sitemap.xml"));
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe(
      "application/xml; charset=utf-8"
    );
    const body = await response.text();
    expect(body.startsWith("<?xml")).toBe(true);
    expect(body).toContain(`<loc>${getSiteOrigin()}/</loc>`);
    expect(body).toContain(`<loc>${getSiteOrigin()}/catalog-search</loc>`);
    expect(body).toContain(`<loc>${getSiteOrigin()}/insights</loc>`);
    expect(body).not.toContain("http://127.0.0.1");
  });

  it("serves llms.txt with purpose, capabilities, and scope", async () => {
    const response = llmsLoader(args("/llms.txt"));
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe(
      "text/plain; charset=utf-8"
    );
    const body = await response.text();
    expect(body).toContain("# AI Search Portal");
    expect(body).toContain("## Purpose");
    expect(body).toContain("## Capabilities");
    expect(body).toContain("## Scope");
    expect(body).toContain("## Pages");
    expect(body).toContain(`${getSiteOrigin()}/`);
    expect(body).toContain("labelled mock fixtures");
  });
});
