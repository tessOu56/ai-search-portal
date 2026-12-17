import type { CatalogSearchViewModel } from "./catalog-search.types";

export type CatalogMatchBannerState =
  | { kind: "noTypeWithRelated"; type: string; relatedCount: number }
  | { kind: "notFound" }
  | { kind: "exact" }
  | { kind: "partial" }
  | null;

type CatalogMatchCounts = {
  relatedCount: number;
  knowledgeCount: number;
  metadataCount: number;
  plinthCount: number;
};

function matchCounts(model: CatalogSearchViewModel): CatalogMatchCounts {
  return {
    relatedCount: model.relatedSuggestions?.length ?? 0,
    knowledgeCount: model.knowledgeResults?.length ?? 0,
    metadataCount: model.sourceCounts?.metadata ?? 0,
    plinthCount: model.sourceCounts?.plinth ?? 0,
  };
}

function noPrimaryAssetHits(counts: CatalogMatchCounts): boolean {
  return (
    counts.metadataCount === 0 &&
    counts.plinthCount === 0 &&
    counts.relatedCount === 0
  );
}

function noTypeWithRelatedBanner(
  model: CatalogSearchViewModel,
  counts: CatalogMatchCounts,
  activeType: string | undefined
): CatalogMatchBannerState {
  if (!model.query || !activeType) return null;
  if (counts.metadataCount > 0 || counts.plinthCount > 0) return null;
  const docCount = counts.relatedCount || counts.knowledgeCount;
  if (docCount === 0) return null;
  return {
    kind: "noTypeWithRelated",
    type: activeType,
    relatedCount: docCount,
  };
}

function assetMatchBanner(
  model: CatalogSearchViewModel,
  counts: CatalogMatchCounts
): CatalogMatchBannerState {
  if (!model.query) return null;
  if (model.scopePublic) return null;
  const status = model.assetMatch?.status;
  if (status === "none" && noPrimaryAssetHits(counts)) {
    return { kind: "notFound" };
  }
  if (status === "exact") return { kind: "exact" };
  if (status === "partial") return { kind: "partial" };
  return null;
}

export function resolveCatalogMatchBanner(
  model: CatalogSearchViewModel
): CatalogMatchBannerState {
  const counts = matchCounts(model);
  const activeType = model.activeType?.trim();
  return (
    noTypeWithRelatedBanner(model, counts, activeType) ??
    assetMatchBanner(model, counts)
  );
}
