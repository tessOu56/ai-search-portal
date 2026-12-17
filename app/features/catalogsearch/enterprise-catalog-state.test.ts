import { describe, expect, it } from "vitest";

import type { CatalogSearchViewModel } from "./catalog-search.types";
import {
  enterpriseCatalogStateKindOrder,
  resolveEnterpriseCatalogState,
} from "./enterprise-catalog-state";

const PACK = "metalcraft-studio";

function baseModel(
  overrides: Partial<CatalogSearchViewModel> = {}
): CatalogSearchViewModel {
  return {
    phase: "hybrid",
    query: "test",
    filters: [],
    results: [],
    pagination: { page: 1, pageSize: 5, total: 0, totalPages: 1 },
    sourceCounts: { metadata: 0, catalog: 0, knowledge: 0, plinth: 0 },
    packId: PACK,
    ...overrides,
  };
}

describe("resolveEnterpriseCatalogState", () => {
  it("derives four distinct kinds without conflation", () => {
    const kinds = new Set(
      enterpriseCatalogStateKindOrder.map((kind) => {
        if (kind === "asset_not_found") {
          return resolveEnterpriseCatalogState({
            model: baseModel({ query: "lunar_invoice_shadow_742" }),
            packId: PACK,
            scopeClassifications: ["public"],
            warehouseLiveAttached: false,
          })?.kind;
        }
        if (kind === "related_documentation") {
          return resolveEnterpriseCatalogState({
            model: baseModel({
              query: "fulfillment",
              activeType: "API",
              knowledgeResults: [
                {
                  id: "k1",
                  name: "Fulfillment runbook",
                  description: "ops",
                  itemType: "narrative",
                  source: "knowledge",
                },
              ],
            }),
            packId: PACK,
            scopeClassifications: ["public"],
            warehouseLiveAttached: false,
          })?.kind;
        }
        if (kind === "access_restricted") {
          return resolveEnterpriseCatalogState({
            model: baseModel({ query: "fact_orders" }),
            packId: PACK,
            scopeClassifications: ["public"],
            warehouseLiveAttached: false,
          })?.kind;
        }
        return resolveEnterpriseCatalogState({
          model: baseModel({
            query: "fact_orders",
            scopePublic: true,
          }),
          packId: PACK,
          scopeClassifications: ["public"],
          warehouseLiveAttached: false,
        })?.kind;
      })
    );
    expect(kinds).toEqual(new Set(enterpriseCatalogStateKindOrder));
  });

  it("returns null when structured catalog assets are visible", () => {
    const state = resolveEnterpriseCatalogState({
      model: baseModel({
        query: "customer",
        sourceCounts: { metadata: 2, catalog: 0, knowledge: 1, plinth: 0 },
        results: [
          {
            id: "tbl-customer-profile",
            name: "dim_customer_profile",
            description: "",
            itemType: "Table",
            source: "metadata",
          },
        ],
      }),
      packId: PACK,
      scopeClassifications: ["public", "internal", "PII", "confidential"],
      warehouseLiveAttached: false,
    });
    expect(state).toBeNull();
  });

  it("orders dataset carries datasetCatalogProfile in pack fixture", async () => {
    const { getMetadataAsset } = await import("~/services/metadata.server");
    const asset = getMetadataAsset("tbl-orders", PACK);
    expect(asset?.datasetCatalogProfile).toBeDefined();
    const profile = asset?.datasetCatalogProfile;
    expect(profile?.authoritativeTable.tableName).toBe("fact_orders");
    expect(profile?.refreshCadence.lastRefreshedAt).toBeTruthy();
    expect(profile?.rowGrain.primaryKeyColumns).toContain("order_id");
    expect(profile?.accessPolicy.requestPath).toMatch(/tbl-orders/);
  });
});
