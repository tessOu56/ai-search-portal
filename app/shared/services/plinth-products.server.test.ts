import { describe, expect, it } from "vitest";

import { loadPackPlinthProducts } from "~/shared/services/context-pack-loader.server";

import {
  isPlinthShopCatalogQuery,
  searchPackPlinthProducts,
} from "./plinth-products.server";

const PACK = "metalcraft-studio";
const MIRROR_COUNT = loadPackPlinthProducts(PACK, process.cwd()).length;

describe("searchPackPlinthProducts", () => {
  it("returns sterling products for query 925", () => {
    const hits = searchPackPlinthProducts("metalcraft-studio", "925", {
      limit: 10,
    });
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.some((p) => p.standards.includes("925"))).toBe(true);
  });

  it("treats storefront marketplace entry as public catalog browse", () => {
    const hits = searchPackPlinthProducts(
      PACK,
      "Metalcraft studios and techniques",
      { limit: 20 }
    );
    expect(hits.length).toBe(MIRROR_COUNT);
  });

  it("returns all public products for Metalcraft shop catalog", () => {
    expect(isPlinthShopCatalogQuery("Metalcraft shop catalog")).toBe(true);
    const hits = searchPackPlinthProducts(
      "metalcraft-studio",
      "Metalcraft shop catalog",
      { limit: 20 }
    );
    expect(hits.length).toBe(MIRROR_COUNT);
  });

  it("returns all products when browseAllWhenEmpty is set", () => {
    const hits = searchPackPlinthProducts(PACK, "", {
      browseAllWhenEmpty: true,
      limit: 20,
    });
    expect(hits.length).toBe(MIRROR_COUNT);
  });

  it("matches ring and CJK product titles for public shelf search", () => {
    for (const q of ["ring", "摺紋純銀戒指"]) {
      const hits = searchPackPlinthProducts(PACK, q, {
        limit: 10,
      });
      expect(hits.length, `query ${q}`).toBeGreaterThan(0);
    }
    const ringHits = searchPackPlinthProducts(PACK, "ring", {
      limit: 10,
    });
    expect(
      ringHits.some((p) => p.id === "prod-phy-1" || p.id === "prod-exp-1")
    ).toBe(true);
  });

  it("matches English product title", () => {
    const hits = searchPackPlinthProducts(
      "metalcraft-studio",
      "Folded Texture Sterling Silver Ring",
      { limit: 5 }
    );
    expect(hits.some((p) => p.id === "prod-phy-1")).toBe(true);
  });
});
