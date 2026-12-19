import type { PortalAudience } from "@ai-search-portal/contracts";

import { getMetadataAsset } from "~/services/metadata.server";
import type { MetadataAssetSummaryContract } from "~/shared/contracts";

/**
 * Partner-facing catalog tab: only assets with a public partner API profile.
 */
export function filterMetadataAssetsForPortalAudience(
  assets: MetadataAssetSummaryContract[],
  audience: PortalAudience | undefined,
  packId: string
): MetadataAssetSummaryContract[] {
  if (audience !== "external-partners") return assets;
  return assets.filter((asset) => {
    const full = getMetadataAsset(asset.id, packId);
    return Boolean(full?.publicPartnerApiProfile);
  });
}

export function suppressNonPartnerCatalogRows(
  audience: PortalAudience | undefined
): boolean {
  return audience === "external-partners";
}
