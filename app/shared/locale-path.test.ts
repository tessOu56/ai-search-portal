import { describe, expect, it } from "vitest";

import {
  hreflangEntriesForMarketingPath,
  localeForMarketingPath,
  localizedMarketingPath,
} from "./locale-path";

describe("locale-path", () => {
  it("maps marketing paths between locales", () => {
    expect(localizedMarketingPath("/", "en")).toBe("/en");
    expect(localizedMarketingPath("/en", "zh-TW")).toBe("/");
    expect(localizedMarketingPath("/about", "en")).toBe("/en/about");
  });

  it("derives locale from path", () => {
    expect(localeForMarketingPath("/en/about")).toBe("en");
    expect(localeForMarketingPath("/about")).toBe("zh-TW");
    expect(localeForMarketingPath("/catalog-search")).toBeNull();
  });

  it("builds hreflang triples", () => {
    const entries = hreflangEntriesForMarketingPath(
      "https://example.com",
      "/en"
    );
    expect(entries).toHaveLength(3);
    expect(entries.map((e) => e.hrefLang).sort()).toEqual([
      "en",
      "x-default",
      "zh-TW",
    ]);
  });
});
