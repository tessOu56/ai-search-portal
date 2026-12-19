import { describe, expect, it } from "vitest";

import type { MetadataAssetSummaryContract } from "~/shared/contracts";

import { filterMetadataAssetsForPortalAudience } from "./catalog-portal-audience-filter";

describe("filterMetadataAssetsForPortalAudience", () => {
  const summary = (id: string, name: string): MetadataAssetSummaryContract => ({
    id,
    name,
    description: name,
    assetType: "API",
    owner: "ops",
    tags: [],
    classification: "public",
    updatedAt: "2026-01-01",
    fqn: `pack.${id}`,
  });

  it("returns all rows for internal-ops", () => {
    const rows = [summary("api-orders", "Internal API")];
    expect(
      filterMetadataAssetsForPortalAudience(
        rows,
        "internal-ops",
        "metalcraft-studio"
      )
    ).toEqual(rows);
  });

  it("keeps only partner-profile assets for external-partners", () => {
    const rows = [
      summary("api-orders", "Internal API"),
      summary("api-orders-status-public", "Partner API"),
      summary("tbl-orders", "fact table"),
    ];
    const filtered = filterMetadataAssetsForPortalAudience(
      rows,
      "external-partners",
      "metalcraft-studio"
    );
    expect(filtered.map((r) => r.id)).toEqual(["api-orders-status-public"]);
  });
});
