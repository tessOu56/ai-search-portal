import { afterEach, describe, expect, it, vi } from "vitest";

import { getCatalogSearchViewModel } from "./catalog-search.server";

const ORIGINAL = process.env.CATALOG_PREVIEW_TRACE;

afterEach(() => {
  if (ORIGINAL == null) delete process.env.CATALOG_PREVIEW_TRACE;
  else process.env.CATALOG_PREVIEW_TRACE = ORIGINAL;
  vi.restoreAllMocks();
});

describe("preview catalog trace", () => {
  it("records index, knowledge, and external stages without the raw question", () => {
    process.env.CATALOG_PREVIEW_TRACE = "1";
    const log = vi.spyOn(console, "dir").mockImplementation(() => {});
    const model = getCatalogSearchViewModel("我要做每日訂單報表", {
      packId: "metalcraft-studio",
      scopeClassifications: ["public"],
    });
    expect(
      model.results.some((row) => row.id === "agg-daily-orders-summary")
    ).toBe(true);
    const serialized = JSON.stringify(log.mock.calls);
    expect(serialized).toContain("catalog.search");
    expect(serialized).toContain("catalog.index");
    expect(serialized).toContain("catalog.knowledge");
    expect(serialized).toContain("catalog.query_length");
    expect(serialized).not.toContain("我要做每日訂單報表");
    expect(serialized).not.toContain("commerce-owner@");
  });
});
