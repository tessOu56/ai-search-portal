import { describe, expect, it } from "vitest";

import { showCatalogIndustryFacets } from "./catalog-industry-facets";
import type { CatalogSearchViewModel } from "./catalog-search.types";

function model(
  partial: Partial<CatalogSearchViewModel>
): CatalogSearchViewModel {
  return {
    phase: "hybrid",
    query: "",
    filters: [],
    results: [],
    pagination: { page: 1, pageSize: 5, total: 0, totalPages: 1 },
    ...partial,
  };
}

describe("showCatalogIndustryFacets", () => {
  it("hides material and auction facets for daily-order queries", () => {
    expect(showCatalogIndustryFacets(model({ query: "每日訂單" }))).toBe(false);
  });

  it("shows industry facets for product queries and active facets", () => {
    expect(showCatalogIndustryFacets(model({ query: "925 戒指" }))).toBe(true);
    expect(
      showCatalogIndustryFacets(
        model({ query: "每日訂單", activeMaterial: "gold" })
      )
    ).toBe(true);
  });
});
