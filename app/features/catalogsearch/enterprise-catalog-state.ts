import type { MetadataAssetSummaryContract } from "@ai-search-portal/contracts";

import { isCatalogWarehouseLiveAttached } from "~/services/catalog-data-plane.server";
import { searchMetadataAssetsUnscoped } from "~/services/metadata.server";
import type { ClassificationTier } from "~/shared/governance/query-scope";

import type { CatalogSearchViewModel } from "./catalog-search.types";

export type EnterpriseCatalogState =
  | {
      kind: "asset_not_found";
      query: string;
    }
  | {
      kind: "related_documentation";
      query: string;
      documentCount: number;
    }
  | {
      kind: "access_restricted";
      query: string;
      asset: MetadataAssetSummaryContract;
      requiredClassification: ClassificationTier;
      requiredSignedInRole: string;
    }
  | {
      kind: "product_scope_no_live_warehouse";
      query: string;
      catalogAssetId: string;
      catalogAssetName: string;
    };

const WAREHOUSE_QUERY =
  /\b(fact_orders|tbl-orders|warehouse|資料倉|數倉|訂單表|order_fact)\b/i;

const SIGNED_IN_ROLE_HINT = "requester (analyst / engineer / data_admin)";

function countRelatedDocuments(model: CatalogSearchViewModel): number {
  const knowledge = model.knowledgeResults?.length ?? 0;
  const related = model.relatedSuggestions?.length ?? 0;
  return knowledge + related;
}

function visibleStructuredAssets(model: CatalogSearchViewModel): number {
  const metadata = model.sourceCounts?.metadata ?? 0;
  const plinth = model.sourceCounts?.plinth ?? 0;
  const catalog = model.sourceCounts?.catalog ?? 0;
  return metadata + plinth + catalog;
}

function pickPrimaryAssetMatch(
  query: string,
  assets: MetadataAssetSummaryContract[]
): MetadataAssetSummaryContract | null {
  const q = query.trim().toLowerCase();
  if (!q || assets.length === 0) return null;
  const exact = assets.find(
    (a) => a.id.toLowerCase() === q || a.name.toLowerCase() === q
  );
  if (exact) return exact;
  if (assets.length === 1) return assets[0] ?? null;
  return assets[0] ?? null;
}

function isStrongBlockedMatch(
  query: string,
  asset: MetadataAssetSummaryContract
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return false;
  if (asset.id.toLowerCase() === q || asset.name.toLowerCase() === q) {
    return true;
  }
  const hay =
    `${asset.name} ${asset.fqn ?? ""} ${asset.description}`.toLowerCase();
  return hay.includes(q) && q.length >= 4;
}

export type ResolveEnterpriseCatalogStateInput = {
  model: CatalogSearchViewModel;
  packId: string;
  scopeClassifications: ClassificationTier[];
  warehouseLiveAttached?: boolean;
};

/**
 * Derives exactly one primary enterprise catalog outcome for active queries with
 * no visible structured asset hits. Returns null when results are shown normally.
 */
function resolveScopeBlockedAssets(
  query: string,
  model: CatalogSearchViewModel,
  packId: string,
  scopeClassifications: ClassificationTier[]
) {
  const unscoped = searchMetadataAssetsUnscoped({
    q: query,
    type: model.activeType,
    packId,
  });
  const allowed = new Set(scopeClassifications);
  return {
    blocked: unscoped.filter((a) => !allowed.has(a.classification)),
    visibleUnscoped: unscoped.filter((a) => allowed.has(a.classification)),
  };
}

export function resolveEnterpriseCatalogState(
  input: ResolveEnterpriseCatalogStateInput
): EnterpriseCatalogState | null {
  const { model, packId, scopeClassifications } = input;
  const query = model.query.trim();
  if (!query) return null;

  const structuredVisible = visibleStructuredAssets(model);
  if (structuredVisible > 0) return null;

  const docCount = countRelatedDocuments(model);
  const warehouseLive =
    input.warehouseLiveAttached ?? isCatalogWarehouseLiveAttached();
  const { blocked, visibleUnscoped } = resolveScopeBlockedAssets(
    query,
    model,
    packId,
    scopeClassifications
  );

  if (
    blocked.length > 0 &&
    WAREHOUSE_QUERY.test(query) &&
    !warehouseLive &&
    model.scopePublic === true
  ) {
    const anchor = pickPrimaryAssetMatch(query, blocked);
    if (anchor) {
      return {
        kind: "product_scope_no_live_warehouse",
        query,
        catalogAssetId: anchor.id,
        catalogAssetName: anchor.name,
      };
    }
  }

  if (blocked.length > 0) {
    const primary = blocked.find((a) => isStrongBlockedMatch(query, a));
    if (primary && visibleUnscoped.length === 0) {
      return {
        kind: "access_restricted",
        query,
        asset: primary,
        requiredClassification: primary.classification,
        requiredSignedInRole: SIGNED_IN_ROLE_HINT,
      };
    }
  }

  if (docCount > 0) {
    if (model.scopePublic === true) {
      return null;
    }
    return {
      kind: "related_documentation",
      query,
      documentCount: docCount,
    };
  }

  if (model.scopePublic === true) {
    return null;
  }

  return {
    kind: "asset_not_found",
    query,
  };
}

export const enterpriseCatalogStateKindOrder = [
  "product_scope_no_live_warehouse",
  "access_restricted",
  "related_documentation",
  "asset_not_found",
] as const;
