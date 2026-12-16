import { describe, expect, it } from "vitest";

import {
  isPlinthShopCatalogQuery,
  searchPackPlinthProducts,
} from "./plinth-products.server";

describe("searchPackPlinthProducts", () => {
  it("returns sterling products for query 925", () => {
    const hits = searchPackPlinthProducts("metalcraft-studio", "925", {
      limit: 10,
    });
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.some((p) => p.standards.includes("925"))).toBe(true);
  });

  it("returns all public products for Metalcraft shop catalog", () => {
    expect(isPlinthShopCatalogQuery("Metalcraft shop catalog")).toBe(true);
    const hits = searchPackPlinthProducts(
      "metalcraft-studio",
      "Metalcraft shop catalog",
      { limit: 20 }
    );
    expect(hits.length).toBe(6);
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
