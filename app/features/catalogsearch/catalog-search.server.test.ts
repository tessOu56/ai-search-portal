import { describe, expect, it } from "vitest";

import { loadPackPlinthProducts } from "~/shared/services/context-pack-loader.server";
import { searchPackPlinthProducts } from "~/shared/services/plinth-products.server";

import {
  getCatalogSearchPlaceholder,
  getCatalogSearchViewModel,
  withEnterpriseCatalogState,
} from "./catalog-search.server";

const METALCRAFT_PACK = "metalcraft-studio";
const ORDERS_TABLE_ID = "tbl-orders";
const FACT_ORDERS_QUERY = "fact_orders";
const METALCRAFT_PLINTH_COUNT = loadPackPlinthProducts(
  METALCRAFT_PACK,
  process.cwd()
).length;

describe("getCatalogSearchViewModel (hybrid metadata bridge)", () => {
  it("returns placeholder phase when no metadata matches", () => {
    const model = getCatalogSearchViewModel("zzz-no-match-xyz");
    expect(model.phase).toBe("placeholder");
    expect(model.sourceCounts?.metadata).toBe(0);
  });

  it("merges knowledge and metadata assets ahead of catalog placeholder rows", () => {
    const model = getCatalogSearchViewModel("customer");
    expect(model.phase).toBe("hybrid");
    expect(
      (model.sourceCounts?.knowledge ?? 0) + (model.sourceCounts?.metadata ?? 0)
    ).toBeGreaterThan(0);
    expect(["knowledge", "metadata"]).toContain(model.results[0]?.source);
    expect(model.results[0]?.detailHref).toMatch(/^\/metadata/);
  });

  it("preserves ai-fallback intent in the view model", () => {
    const model = getCatalogSearchViewModel("orders", {
      intent: "ai-fallback",
    });
    expect(model.intent).toBe("ai-fallback");
  });

  it("keeps AI fallback intent on metadata detail links", () => {
    const model = getCatalogSearchViewModel("orders", {
      intent: "ai-fallback",
      packId: METALCRAFT_PACK,
    });
    const href = model.results.find((row) =>
      row.detailHref?.includes("/metadata/")
    )?.detailHref;
    expect(href).toContain("catIntent=ai-fallback");
  });

  it("attaches labelled synthetic samples to the daily-orders aggregate row", () => {
    const model = getCatalogSearchViewModel("每日訂單", {
      packId: METALCRAFT_PACK,
      journeyTask: "daily-orders",
    });
    const aggregate = model.results.find(
      (row) => row.id === "agg-daily-orders-summary"
    );
    expect(aggregate?.samplePreview?.length).toBeGreaterThan(0);
    expect(aggregate?.samplePreview?.[0]?.paidOrderCount).toBeGreaterThan(0);
  });

  it("pins the daily-orders aggregate first when the task is open without a query", () => {
    const model = getCatalogSearchViewModel("", {
      packId: METALCRAFT_PACK,
      journeyTask: "daily-orders",
    });
    expect(model.results[0]?.id).toBe("agg-daily-orders-summary");
    expect(model.results[0]?.samplePreview?.length).toBeGreaterThan(0);
  });

  it("shows the English aggregate title when the page locale is English", () => {
    const model = getCatalogSearchViewModel("daily orders", {
      packId: METALCRAFT_PACK,
      journeyTask: "daily-orders",
      locale: "en",
    });
    const aggregate = model.results.find(
      (row) => row.id === "agg-daily-orders-summary"
    );
    expect(aggregate?.name).toBe("Daily Orders Summary");
  });

  it("uses English Plinth titles and summaries on the English catalog", () => {
    const model = getCatalogSearchViewModel("925", {
      packId: METALCRAFT_PACK,
      scopeClassifications: ["public"],
      scopePublic: true,
      locale: "en",
    });
    const plinth = model.results.filter((row) => row.source === "plinth");
    expect(plinth.length).toBeGreaterThan(0);
    const han = /\p{Script=Han}/u;
    for (const row of plinth) {
      expect(row.name).not.toMatch(han);
      expect(row.description).not.toMatch(han);
    }
  });

  it("returns only the exact restricted export API on the catalog UI path", () => {
    const query = "POST /api/v2/customers/export";
    const signedIn = withEnterpriseCatalogState(
      getCatalogSearchViewModel(query, {
        packId: METALCRAFT_PACK,
        scopeClassifications: ["public", "internal", "PII", "confidential"],
      }),
      {
        packId: METALCRAFT_PACK,
        scopeClassifications: ["public", "internal", "PII", "confidential"],
      }
    );
    expect(signedIn.results.map((row) => row.id)).toEqual([
      "api-customer-export",
    ]);
    expect(signedIn.results.some((row) => row.name.startsWith("GET "))).toBe(
      false
    );

    const loggedOut = withEnterpriseCatalogState(
      getCatalogSearchViewModel(query, {
        packId: METALCRAFT_PACK,
        scopeClassifications: ["public"],
        scopePublic: true,
      }),
      {
        packId: METALCRAFT_PACK,
        scopeClassifications: ["public"],
      }
    );
    expect(loggedOut.results).toEqual([]);
    expect(loggedOut.results.some((row) => row.name.startsWith("GET "))).toBe(
      false
    );
    expect(loggedOut.enterpriseCatalogState).toMatchObject({
      kind: "access_restricted",
      asset: { id: "api-customer-export" },
    });
  });

  it("keeps exact fact_orders out of anonymous results so the restricted verdict can show", () => {
    const loggedOut = withEnterpriseCatalogState(
      getCatalogSearchViewModel(FACT_ORDERS_QUERY, {
        packId: METALCRAFT_PACK,
        scopeClassifications: ["public"],
      }),
      {
        packId: METALCRAFT_PACK,
        scopeClassifications: ["public"],
      }
    );
    expect(loggedOut.results.map((row) => row.id)).not.toContain(
      ORDERS_TABLE_ID
    );
    expect(loggedOut.enterpriseCatalogState).toMatchObject({
      kind: "access_restricted",
      asset: { id: ORDERS_TABLE_ID },
    });

    const publicScope = withEnterpriseCatalogState(
      getCatalogSearchViewModel(FACT_ORDERS_QUERY, {
        packId: METALCRAFT_PACK,
        scopeClassifications: ["public"],
        scopePublic: true,
      }),
      {
        packId: METALCRAFT_PACK,
        scopeClassifications: ["public"],
      }
    );
    expect(publicScope.results.map((row) => row.id)).not.toContain(
      ORDERS_TABLE_ID
    );
    expect(publicScope.enterpriseCatalogState).toMatchObject({
      kind: "product_scope_no_live_warehouse",
      catalogAssetId: ORDERS_TABLE_ID,
    });
  });

  it("does not treat a gibberish daily-orders query as an aggregate hit", () => {
    const model = getCatalogSearchViewModel("zzzz-not-a-hit", {
      packId: METALCRAFT_PACK,
      journeyTask: "daily-orders",
    });
    expect(
      model.results.some((row) => row.id === "agg-daily-orders-summary")
    ).toBe(false);
  });
});

describe("getCatalogSearchPlaceholder (legacy placeholder)", () => {
  it("returns filters and mock rows", () => {
    const model = getCatalogSearchPlaceholder("");
    expect(model.phase).toBe("placeholder");
    expect(model.filters.length).toBeGreaterThan(0);
    expect(model.results.length).toBeGreaterThan(0);
    expect(model.pagination.total).toBeGreaterThan(0);
  });

  it("filters placeholder rows by type and clamps overflow pages", () => {
    const filtered = getCatalogSearchPlaceholder("", { type: "Dataset" });
    expect(filtered.results.every((row) => row.itemType === "Dataset")).toBe(
      true
    );

    const overflow = getCatalogSearchPlaceholder("", { page: 99 });
    expect(overflow.pagination.page).toBe(overflow.pagination.totalPages);
    expect(overflow.pagination.page).toBeGreaterThanOrEqual(1);
  });
});

describe("getCatalogSearchViewModel (facets and paging)", () => {
  it("keeps Table metadata matches ahead of catalog placeholders", () => {
    const model = getCatalogSearchViewModel("customer", { type: "Table" });
    expect(model.activeType).toBe("Table");
    expect(model.sourceCounts?.metadata).toBeGreaterThan(0);
    expect(
      model.results
        .filter((row) => row.source === "metadata")
        .every((row) => row.itemType === "Table")
    ).toBe(true);
    expect(
      model.results.some((row) => row.detailHref?.includes("/metadata/"))
    ).toBe(true);
  });

  it("returns plinth storefront products for anonymous-friendly queries", () => {
    const model = getCatalogSearchViewModel("925", {
      packId: METALCRAFT_PACK,
      scopeClassifications: ["public"],
    });
    expect(model.sourceCounts?.plinth).toBeGreaterThan(0);
    const mat2 = searchPackPlinthProducts(METALCRAFT_PACK, "925", {
      limit: 20,
    }).find((p) => p.id === "prod-mat-2");
    expect(mat2?.storefrontUrlEn).toContain("/works/prod-mat-2");
    expect(
      model.results.some(
        (r) => r.source === "plinth" && r.shopHref?.includes("/works/")
      )
    ).toBe(true);
  });

  it("returns plinth products for Metalcraft shop catalog", () => {
    const model = getCatalogSearchViewModel("Metalcraft shop catalog", {
      packId: METALCRAFT_PACK,
      scopeClassifications: ["public"],
    });
    expect(model.sourceCounts?.plinth).toBe(METALCRAFT_PLINTH_COUNT);
    expect(model.results[0]?.source).toBe("plinth");
  });

  it("drops catalog placeholders when a commerce facet is active", () => {
    const model = getCatalogSearchViewModel("", {
      packId: METALCRAFT_PACK,
      productType: "experience",
    });
    expect(model.sourceCounts?.catalog).toBe(0);
    expect(model.sourceCounts?.knowledge).toBeGreaterThan(0);
    expect(model.results.every((row) => row.source !== "catalog")).toBe(true);
  });

  it("lists plinth products on empty query when plinthPublicBrowse is enabled", () => {
    const model = getCatalogSearchViewModel("", {
      packId: METALCRAFT_PACK,
      scopeClassifications: ["public"],
      plinthPublicBrowse: true,
    });
    expect(model.sourceCounts?.plinth).toBe(METALCRAFT_PLINTH_COUNT);
    expect(model.results.some((r) => r.source === "plinth")).toBe(true);
  });

  it("returns public order APIs for orders query in anonymous scope (enterprise catalog)", () => {
    const model = getCatalogSearchViewModel("orders", {
      type: "API",
      packId: METALCRAFT_PACK,
      scopeClassifications: ["public"],
    });
    expect(model.results.some((r) => r.id === "api-orders-status-public")).toBe(
      true
    );
    expect(model.knowledgeResults?.length ?? 0).toBeGreaterThan(0);
  });

  it("keeps related knowledge when a type filter excludes metadata matches (enterprise)", () => {
    const model = getCatalogSearchViewModel("fulfillment", {
      type: "API",
      packId: METALCRAFT_PACK,
      scopeClassifications: ["public"],
    });
    expect(model.sourceCounts?.metadata).toBe(0);
    expect((model.knowledgeResults?.length ?? 0) > 0).toBe(true);
    expect((model.relatedSuggestions?.length ?? 0) > 0).toBe(true);
  });

  it("keeps only partner APIs on signed-in empty external-partners browse", () => {
    const model = getCatalogSearchViewModel("", {
      packId: METALCRAFT_PACK,
      portalAudience: "external-partners",
      scopeClassifications: ["public", "internal", "confidential", "PII"],
    });
    expect(model.sourceCounts?.metadata).toBeGreaterThan(0);
    expect(model.results.length).toBeGreaterThan(0);
    expect(
      model.results.every(
        (row) =>
          row.id === "api-orders-status-public" ||
          row.detailHref?.includes("api-orders-status-public")
      )
    ).toBe(true);
    expect(model.results.some((row) => row.id === ORDERS_TABLE_ID)).toBe(false);
  });

  it("pages hybrid results past page 1", () => {
    const pageOne = getCatalogSearchViewModel("");
    expect(pageOne.pagination.total).toBeGreaterThan(
      pageOne.pagination.pageSize
    );
    const pageTwo = getCatalogSearchViewModel("", { page: 2 });
    expect(pageTwo.pagination.page).toBe(2);
    expect(pageTwo.results[0]?.id).not.toBe(pageOne.results[0]?.id);
  });
});
