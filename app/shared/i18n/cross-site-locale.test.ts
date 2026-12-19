import { describe, expect, it } from "vitest";

import { parseCrossSiteLocaleFromSearchParams } from "./cross-site-locale";
import { getLocale, localeCookie } from "./server";

describe("cross-site locale handoff", () => {
  it("parses eventLocale, lang, and locale query aliases", () => {
    expect(
      parseCrossSiteLocaleFromSearchParams(
        new URLSearchParams("eventLocale=zh-TW")
      )
    ).toBe("zh-TW");
    expect(
      parseCrossSiteLocaleFromSearchParams(new URLSearchParams("lang=en"))
    ).toBe("en");
    expect(
      parseCrossSiteLocaleFromSearchParams(new URLSearchParams("locale=zh-TW"))
    ).toBe("zh-TW");
  });

  it("applies eventLocale on catalog-search when no locale cookie is set", async () => {
    const locale = await getLocale({
      headers: { get: () => null },
      url: "http://localhost/catalog-search?eventLocale=zh-TW&source=nx-playground",
    });
    expect(locale).toBe("zh-TW");
  });

  it("keeps zh-TW when Accept-Language lists Chinese before English", async () => {
    const locale = await getLocale({
      headers: {
        get: (name) =>
          name === "Accept-Language"
            ? "zh-TW,zh;q=0.9,en-US;q=0.8,en;q=0.7"
            : null,
      },
      url: "http://localhost/catalog-search?q=orders&pack=metalcraft-studio",
    });
    expect(locale).toBe("zh-TW");
  });

  it("uses English when Accept-Language prefers English", async () => {
    const locale = await getLocale({
      headers: {
        get: (name) =>
          name === "Accept-Language" ? "en-US,en;q=0.9,zh-TW;q=0.8" : null,
      },
      url: "http://localhost/catalog-search",
    });
    expect(locale).toBe("en");
  });

  it("prefers explicit locale cookie over eventLocale query", async () => {
    const cookie = await localeCookie.serialize("en");
    const locale = await getLocale({
      headers: {
        get: (name) => (name === "Cookie" ? cookie : null),
      },
      url: "http://localhost/catalog-search?eventLocale=zh-TW",
    });
    expect(locale).toBe("en");
  });
});
