import { describe, expect, it } from "vitest";

import { AI_SEARCH_BASE_URL } from "../../config/deployment-urls.mjs";
import { absoluteUrl, getSiteOrigin, SITE_ORIGIN } from "./siteorigin";

describe("site origin", () => {
  it("reads the configured public origin once", () => {
    expect(SITE_ORIGIN).toBe(new URL(AI_SEARCH_BASE_URL).origin);
    expect(getSiteOrigin()).toBe(SITE_ORIGIN);
    expect(
      SITE_ORIGIN.startsWith("https://") || SITE_ORIGIN.startsWith("http://")
    ).toBe(true);
  });

  it("builds absolute URLs on that origin, not the inbound host", () => {
    expect(absoluteUrl("/og-image.png")).toBe(`${SITE_ORIGIN}/og-image.png`);
    expect(absoluteUrl("robots.txt")).toBe(`${SITE_ORIGIN}/robots.txt`);
  });
});
