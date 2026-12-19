import { describe, expect, it } from "vitest";

import type { CatalogSearchViewModel } from "./catalog-search.types";
import {
  isFixedDailyOrdersDemo,
  pickCatalogRecommendedRow,
} from "./CatalogRecommendedResult";

function model(
  partial: Partial<CatalogSearchViewModel>
): CatalogSearchViewModel {
  return {
    phase: "hybrid",
    query: "每日訂單",
    filters: [],
    results: [],
    pagination: { page: 1, pageSize: 5, total: 0, totalPages: 1 },
    ...partial,
  };
}

describe("pickCatalogRecommendedRow", () => {
  it("prefers the daily-orders aggregate when that task is active", () => {
    const picked = pickCatalogRecommendedRow(
      model({
        journeyTask: "daily-orders",
        results: [
          {
            id: "tbl-orders",
            name: "fact_orders",
            description: "facts",
            itemType: "Table",
            source: "metadata",
          },
          {
            id: "agg-daily-orders-summary",
            name: "每日訂單摘要",
            description: "rollup",
            itemType: "Dashboard",
            source: "metadata",
          },
        ],
      })
    );
    expect(picked?.id).toBe("agg-daily-orders-summary");
  });

  it("labels a pinned daily-orders card as a fixed demo when the query does not match", () => {
    const aggregate = {
      id: "agg-daily-orders-summary",
      name: "每日訂單摘要",
      description: "rollup",
      itemType: "Dashboard",
      source: "metadata" as const,
    };
    expect(
      isFixedDailyOrdersDemo(
        model({
          journeyTask: "daily-orders",
          query: "zzzz-not-a-hit",
          results: [aggregate],
        }),
        aggregate
      )
    ).toBe(true);
    expect(
      isFixedDailyOrdersDemo(
        model({
          journeyTask: "daily-orders",
          query: "每日訂單",
          results: [aggregate],
        }),
        aggregate
      )
    ).toBe(false);
  });
});
