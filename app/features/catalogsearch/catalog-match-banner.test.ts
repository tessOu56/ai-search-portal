import { describe, expect, it } from "vitest";

import { resolveCatalogMatchBanner } from "./catalog-match-banner";
import type { CatalogSearchViewModel } from "./catalog-search.types";

function minimalModel(
  overrides: Partial<CatalogSearchViewModel> = {}
): CatalogSearchViewModel {
  return {
    phase: "hybrid",
    query: "",
    filters: [],
    results: [],
    pagination: { page: 1, pageSize: 5, total: 0, totalPages: 1 },
    ...overrides,
  };
}

describe("resolveCatalogMatchBanner", () => {
  it("prefers no-type-with-related over not-found when knowledge exists", () => {
    const banner = resolveCatalogMatchBanner(
      minimalModel({
        query: "fulfillment",
        activeType: "API",
        assetMatch: { status: "none", exactAssetId: null },
        sourceCounts: { metadata: 0, catalog: 0, knowledge: 1 },
        knowledgeResults: [
          {
            id: "k1",
            name: "n",
            description: "d",
            itemType: "ops",
            source: "knowledge",
          },
        ],
        relatedSuggestions: [
          {
            id: "k1",
            name: "n",
            description: "d",
            itemType: "ops",
            source: "knowledge",
          },
        ],
      })
    );
    expect(banner).toEqual({
      kind: "noTypeWithRelated",
      type: "API",
      relatedCount: 1,
    });
  });

  it("returns notFound only when no assets or related rows exist", () => {
    const banner = resolveCatalogMatchBanner(
      minimalModel({
        query: "missing-asset",
        assetMatch: { status: "none", exactAssetId: null },
        sourceCounts: { metadata: 0, catalog: 0, knowledge: 0, plinth: 0 },
      })
    );
    expect(banner).toEqual({ kind: "notFound" });
  });
});
