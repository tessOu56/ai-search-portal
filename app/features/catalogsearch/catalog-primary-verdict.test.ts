import { describe, expect, it } from "vitest";

import {
  resolveCatalogPrimaryVerdict,
  shouldSuppressCatalogEmptyTable,
} from "./catalog-primary-verdict";
import type { CatalogSearchViewModel } from "./catalog-search.types";

const PACK = "metalcraft-studio";

function baseModel(
  overrides: Partial<CatalogSearchViewModel> = {}
): CatalogSearchViewModel {
  return {
    phase: "hybrid",
    query: "fact_orders",
    filters: [],
    results: [],
    pagination: { page: 1, pageSize: 5, total: 0, totalPages: 1 },
    sourceCounts: { metadata: 0, catalog: 0, knowledge: 0, plinth: 0 },
    packId: PACK,
    ...overrides,
  };
}

describe("resolveCatalogPrimaryVerdict", () => {
  it("returns restricted_found and suppresses empty table messaging", () => {
    const verdict = resolveCatalogPrimaryVerdict(baseModel(), {
      kind: "access_restricted",
      query: "fact_orders",
      asset: {
        id: "tbl-orders",
        name: "fact_orders",
        description: "",
        assetType: "Table",
        owner: "o",
        tags: [],
        classification: "internal",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      requiredClassification: "internal",
      requiredSignedInRole: "requester",
    });
    expect(verdict?.kind).toBe("restricted_found");
    expect(shouldSuppressCatalogEmptyTable(verdict)).toBe(true);
  });

  it("returns accessible when structured rows exist", () => {
    const verdict = resolveCatalogPrimaryVerdict(
      baseModel({
        sourceCounts: { metadata: 1, catalog: 0, knowledge: 0, plinth: 0 },
      }),
      null
    );
    expect(verdict?.kind).toBe("accessible");
  });
});
