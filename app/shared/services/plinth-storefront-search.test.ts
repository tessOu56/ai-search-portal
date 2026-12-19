import { describe, expect, it } from "vitest";

import { getCatalogSearchViewModel } from "~/features/catalogsearch/catalog-search.server";

import { searchPackPlinthProducts } from "./plinth-products.server";
import {
  buildPortalPublicSearchUrl,
  expectedStorefrontProductPath,
  parsePlinthPortalSearchUrl,
  STOREFRONT_PRODUCT_PAGE_PORTAL_SEARCH_EXAMPLE,
} from "./plinth-storefront-search";

const METALCRAFT_PACK = "metalcraft-studio";
const ACCEPTANCE_PRODUCT_ID = "prod-mat-2";

describe("Plinth storefront → portal search URL", () => {
  it("parses the LIVE product-page portal search link", () => {
    const parsed = parsePlinthPortalSearchUrl(
      STOREFRONT_PRODUCT_PAGE_PORTAL_SEARCH_EXAMPLE
    );
    expect(parsed).not.toBeNull();
    expect(parsed?.scope).toBe("public");
    expect(parsed?.q).toContain("925");
    expect(parsed?.q).toContain("銀線");
  });

  it("returns prod-mat-2 for the storefront product-page query", () => {
    const parsed = parsePlinthPortalSearchUrl(
      STOREFRONT_PRODUCT_PAGE_PORTAL_SEARCH_EXAMPLE
    );
    if (!parsed?.q) {
      throw new Error("expected parsed storefront URL with q");
    }
    const plinthHits = searchPackPlinthProducts(METALCRAFT_PACK, parsed.q, {
      limit: 20,
    });
    const mat2 = plinthHits.find((p) => p.id === ACCEPTANCE_PRODUCT_ID);
    expect(mat2).toBeDefined();
    expect(mat2?.storefrontUrlEn).toBe(
      expectedStorefrontProductPath(ACCEPTANCE_PRODUCT_ID)
    );

    const model = getCatalogSearchViewModel(parsed.q, {
      packId: METALCRAFT_PACK,
      scopeClassifications: ["public"],
      scopePublic: true,
    });
    expect(model.sourceCounts?.plinth).toBeGreaterThan(0);
    const mat2Row = model.results.find(
      (r) => r.id === `plinth-${ACCEPTANCE_PRODUCT_ID}`
    );
    expect(mat2Row).toBeDefined();
    expect(mat2Row?.shopHref).toContain("/works/prod-mat-2");
  });

  it("returns prod-mat-2 for anonymous query 925", () => {
    const model = getCatalogSearchViewModel("925", {
      packId: METALCRAFT_PACK,
      scopeClassifications: ["public"],
      scopePublic: true,
    });
    expect(model.sourceCounts?.plinth).toBeGreaterThan(0);
    const mat2 = searchPackPlinthProducts(METALCRAFT_PACK, "925", {
      limit: 20,
    }).find((p) => p.id === ACCEPTANCE_PRODUCT_ID);
    expect(mat2?.storefrontUrlEn).toBe(
      expectedStorefrontProductPath(ACCEPTANCE_PRODUCT_ID)
    );
  });

  it("parses canonical productId deep link without q", () => {
    const href = buildPortalPublicSearchUrl({
      productId: "prod-phy-18",
      source: "plinth",
      pack: "metalcraft-studio",
    });
    const parsed = parsePlinthPortalSearchUrl(href);
    expect(parsed?.productId).toBe("prod-phy-18");
    expect(parsed?.source).toBe("plinth");
    expect(parsed?.scope).toBe("public");
    const model = getCatalogSearchViewModel("", {
      packId: METALCRAFT_PACK,
      scopePublic: true,
      scopeClassifications: ["public"],
      productId: parsed?.productId,
      plinthSource: parsed?.source,
    });
    expect(model.sourceCounts?.plinth).toBe(1);
    expect(model.results[0]?.id).toBe("plinth-prod-phy-18");
  });

  it("parses storefront marketplace entry query", () => {
    const href =
      "https://ai.tess-portfolio.workers.dev/en/search?q=Metalcraft+studios+and+techniques&scope=public";
    const parsed = parsePlinthPortalSearchUrl(href);
    expect(parsed?.q).toBe("Metalcraft studios and techniques");
    if (!parsed?.q) {
      throw new Error("expected parsed marketplace URL with q");
    }
    const model = getCatalogSearchViewModel(parsed.q, {
      packId: METALCRAFT_PACK,
      scopeClassifications: ["public"],
      plinthPublicBrowse: false,
    });
    expect(model.sourceCounts?.plinth).toBeGreaterThan(0);
  });
});
