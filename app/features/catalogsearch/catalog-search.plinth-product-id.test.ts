import { PLINTH_PRODUCT_DEEPLINK_ACCEPTANCE_ID } from "@ai-search-portal/contracts";
import { describe, expect, it } from "vitest";

import { getCatalogSearchViewModel } from "./catalog-search.server";
import { resolvePlinthProductDeepLink } from "./catalog-search-plinth-product.server";

const PACK = "metalcraft-studio";

describe("Plinth productId deep link", () => {
  it("resolves synced prod-phy-18 by canonical id", () => {
    const deepLink = resolvePlinthProductDeepLink(
      PACK,
      PLINTH_PRODUCT_DEEPLINK_ACCEPTANCE_ID,
      { source: "plinth" }
    );
    expect(deepLink.status).toBe("resolved");
    if (deepLink.status !== "resolved") return;
    expect(deepLink.product.titleZh).toBe("鹽埕碼頭錘紋戒");

    const model = getCatalogSearchViewModel("", {
      packId: PACK,
      scopePublic: true,
      scopeClassifications: ["public"],
      productId: PLINTH_PRODUCT_DEEPLINK_ACCEPTANCE_ID,
      plinthSource: "plinth",
    });
    expect(model.plinthProductDeepLink?.status).toBe("resolved");
    expect(model.sourceCounts?.plinth).toBe(1);
    const row = model.results.find(
      (r) => r.id === `plinth-${PLINTH_PRODUCT_DEEPLINK_ACCEPTANCE_ID}`
    );
    expect(row?.name).toBe("鹽埕碼頭錘紋戒");
    expect(row?.shopHref).toMatch(/\/works\/prod-phy-18/);
  });

  it("uses the English product title on the English catalog", () => {
    const deepLink = resolvePlinthProductDeepLink(
      PACK,
      PLINTH_PRODUCT_DEEPLINK_ACCEPTANCE_ID,
      { source: "plinth" }
    );
    expect(deepLink.status).toBe("resolved");
    if (deepLink.status !== "resolved") return;
    const model = getCatalogSearchViewModel("", {
      packId: PACK,
      scopePublic: true,
      scopeClassifications: ["public"],
      productId: PLINTH_PRODUCT_DEEPLINK_ACCEPTANCE_ID,
      plinthSource: "plinth",
      locale: "en",
    });
    const row = model.results.find(
      (r) => r.id === `plinth-${PLINTH_PRODUCT_DEEPLINK_ACCEPTANCE_ID}`
    );
    expect(row?.name).toBe(deepLink.product.titleEn);
    expect(row?.description).toBe(deepLink.product.summaryEn);
  });

  it("marks unknown product ids as unsynced (not generic no-match)", () => {
    const model = getCatalogSearchViewModel("", {
      packId: PACK,
      scopePublic: true,
      scopeClassifications: ["public"],
      productId: "non-existent-id",
      plinthSource: "plinth",
    });
    expect(model.plinthProductDeepLink?.status).toBe("unsynced");
    expect(model.plinthProductDeepLink?.productId).toBe("non-existent-id");
    expect(model.results).toHaveLength(0);
    expect(model.plinthProductDeepLink?.storefrontWorksUrl).toMatch(
      /\/works\/non-existent-id/
    );
  });

  it("routes productId deep links without scope=public to Plinth public view", () => {
    const model = getCatalogSearchViewModel("", {
      packId: PACK,
      productId: "prod-exp-2",
      plinthSource: "plinth",
    });
    expect(model.scopePublic).toBe(true);
    expect(model.plinthProductDeepLink?.status).toBe("unsynced");
    expect(model.plinthProductDeepLink?.productId).toBe("prod-exp-2");
  });
});
