import { PLINTH_MIRROR_ACCEPTANCE_PRODUCT_ID } from "@ai-search-portal/contracts";
import { describe, expect, it } from "vitest";

import { searchPackPlinthProducts } from "~/shared/services/plinth-products.server";

import { getCatalogSearchViewModel } from "./catalog-search.server";

const METALCRAFT_PACK = "metalcraft-studio";

describe("getCatalogSearchViewModel (scope=public Plinth)", () => {
  it("returns only plinth products for 925 and links prod-mat-2 to storefront /works/", () => {
    const model = getCatalogSearchViewModel("925", {
      packId: METALCRAFT_PACK,
      scopeClassifications: ["public"],
      scopePublic: true,
    });
    expect(model.scopePublic).toBe(true);
    expect(model.sourceCounts?.metadata).toBe(0);
    expect(model.sourceCounts?.catalog).toBe(0);
    expect(model.sourceCounts?.knowledge).toBe(0);
    expect(model.sourceCounts?.plinth).toBeGreaterThan(0);
    expect(model.knowledgeResults).toEqual([]);
    expect(model.relatedSuggestions).toEqual([]);
    const mat2Row = model.results.find(
      (r) => r.id === `plinth-${PLINTH_MIRROR_ACCEPTANCE_PRODUCT_ID}`
    );
    expect(mat2Row?.shopHref).toContain("/works/prod-mat-2");
    expect(mat2Row?.detailHref).toBeUndefined();

    const mat2 = searchPackPlinthProducts(METALCRAFT_PACK, "925", {
      limit: 20,
    }).find((p) => p.id === PLINTH_MIRROR_ACCEPTANCE_PRODUCT_ID);
    expect(mat2?.storefrontUrlEn).toContain("/works/prod-mat-2");
  });

  it("exposes mirror provenance for indexed-at display", () => {
    const model = getCatalogSearchViewModel("925", {
      packId: METALCRAFT_PACK,
      scopePublic: true,
    });
    expect(model.plinthMirrorProvenance?.indexedAt).toMatch(
      /^\d{4}-\d{2}-\d{2}T/
    );
    expect(model.plinthMirrorProvenance?.sourcePath.length).toBeGreaterThan(0);
  });

  it("does not surface enterprise metadata for orders in public scope", () => {
    const model = getCatalogSearchViewModel("orders", {
      packId: METALCRAFT_PACK,
      type: "API",
      scopeClassifications: ["public"],
      scopePublic: true,
    });
    expect(model.sourceCounts?.plinth).toBe(0);
    expect(model.sourceCounts?.metadata).toBe(0);
    expect(model.results).toEqual([]);
    expect(model.relatedSuggestions).toEqual([]);
  });

  it("no-match keeps plinth-only counts with no knowledge fallback", () => {
    const model = getCatalogSearchViewModel("zzz-no-plinth-match-xyz", {
      packId: METALCRAFT_PACK,
      scopePublic: true,
    });
    expect(model.results.length).toBe(0);
    expect(model.knowledgeResults).toEqual([]);
    expect(model.assetMatch?.status).toBe("none");
  });
});
