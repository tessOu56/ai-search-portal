import { describe, expect, it } from "vitest";

import { resolveCatalogAssetMatch } from "./catalog-asset-match";

describe("resolveCatalogAssetMatch", () => {
  const assets = [
    {
      id: "tbl-orders",
      name: "fact_orders",
      description: "",
      assetType: "Table" as const,
      owner: "x@metalcraft.demo",
      classification: "internal" as const,
      tags: [],
      updatedAt: "2026-01-01T00:00:00.000Z",
      fqn: "f",
    },
  ];

  it("returns none for fictional asset ids", () => {
    expect(
      resolveCatalogAssetMatch("lunar_invoice_shadow_742", []).status
    ).toBe("none");
  });

  it("returns exact for id match", () => {
    expect(resolveCatalogAssetMatch("tbl-orders", assets).status).toBe("exact");
  });
});
