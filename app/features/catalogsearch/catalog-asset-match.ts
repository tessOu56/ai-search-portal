import type { MetadataAssetSummaryContract } from "@ai-search-portal/contracts";

export type CatalogAssetMatchStatus = "exact" | "partial" | "none";

export function resolveCatalogAssetMatch(
  query: string,
  assets: MetadataAssetSummaryContract[]
): {
  status: CatalogAssetMatchStatus;
  exactAssetId: string | null;
} {
  const q = query.trim().toLowerCase();
  if (!q) {
    return { status: "partial", exactAssetId: null };
  }
  const exact = assets.find(
    (asset) => asset.id.toLowerCase() === q || asset.name.toLowerCase() === q
  );
  if (exact) {
    return { status: "exact", exactAssetId: exact.id };
  }
  if (assets.length > 0) {
    return { status: "partial", exactAssetId: null };
  }
  return { status: "none", exactAssetId: null };
}
