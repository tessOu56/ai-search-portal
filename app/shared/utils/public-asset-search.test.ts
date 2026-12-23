import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  comparePublicAssetSearch,
  matchPublicAssets,
  type PublicSearchAsset,
} from "./public-asset-search";

const PACK_ASSETS = JSON.parse(
  readFileSync(
    path.resolve("content/context-packs/metalcraft-studio/assets.json"),
    "utf8"
  )
) as PublicSearchAsset[];

describe("public asset search comparison", () => {
  it("finds the daily-orders aggregate for the report sentence substring misses", () => {
    const compared = comparePublicAssetSearch(
      PACK_ASSETS,
      "我要做每日訂單報表"
    );
    expect(compared.substringIds).toEqual([]);
    expect(compared.miniSearchIds[0]).toBe("agg-daily-orders-summary");
    expect(compared.hybridIds[0]).toBe("agg-daily-orders-summary");
  });

  it("keeps substring hits for short catalog keywords", () => {
    for (const query of ["孤品", "orders", "PII", "customer", "fact_orders"]) {
      const compared = comparePublicAssetSearch(PACK_ASSETS, query);
      expect(compared.substringIds.length).toBeGreaterThan(0);
      expect(compared.hybridIds.slice(0, compared.substringIds.length)).toEqual(
        compared.substringIds
      );
    }
  });

  it("leaves gibberish empty after the score floor", () => {
    for (const query of [
      "zzz-no-match-xyz",
      "zzzz-not-a-hit",
      "lunar_invoice_shadow_742",
    ]) {
      expect(
        matchPublicAssets(PACK_ASSETS, query, { includeId: false })
      ).toEqual([]);
    }
  });

  it("ranks the aggregate first for mixed English report wording", () => {
    const hits = matchPublicAssets(PACK_ASSETS, "daily orders report", {
      includeId: false,
    });
    expect(hits[0]?.id).toBe("agg-daily-orders-summary");
  });

  it("returns only the exact restricted export API for its full path", () => {
    const hits = matchPublicAssets(
      PACK_ASSETS,
      "POST /api/v2/customers/export",
      { includeId: false }
    );
    expect(hits.map((row) => row.id)).toEqual(["api-customer-export"]);
    expect(hits.some((row) => row.name.startsWith("GET "))).toBe(false);
  });
});
