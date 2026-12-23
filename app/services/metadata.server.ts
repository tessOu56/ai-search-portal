import {
  DEFAULT_CONTEXT_PACK_ID,
  type MetadataAssetDetailContract,
  type MetadataAssetSummaryContract,
} from "@ai-search-portal/contracts";

import { topologicalSort } from "~/lib/lineage/kahn";
import {
  loadPackAssets,
  resetContextPackCache,
  resolveContentRoot,
} from "~/shared/services/context-pack-loader.server";
import {
  findExactPublicAssetMatches,
  matchPublicAssets,
} from "~/shared/utils/public-asset-search";

const PAGE_SIZE = 5;

type MetadataLineageNode = {
  id: string;
  label: string;
  type: "table" | "column" | "api" | "dashboard" | "database";
};

export type ListMetadataParams = {
  q?: string;
  type?: string;
  page?: number;
  packId?: string;
  /** Optional page size override for in-process catalog assembly (capped). */
  pageSize?: number;
  /** When set, hide assets outside the active query scope (e.g. anonymous → public only). */
  scopeClassifications?: readonly string[];
};

export type ListMetadataResult = {
  data: MetadataAssetSummaryContract[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

function toSummary(
  asset: MetadataAssetDetailContract
): MetadataAssetSummaryContract {
  return {
    id: asset.id,
    name: asset.name,
    description: asset.description,
    assetType: asset.assetType,
    owner: asset.owner,
    department: asset.department,
    tags: asset.tags,
    classification: asset.classification,
    updatedAt: asset.updatedAt,
    fqn: asset.fqn,
  };
}

function loadAssetsForPack(packId: string): MetadataAssetDetailContract[] {
  return loadPackAssets(packId, resolveContentRoot());
}

function applyClassificationScope(
  rows: MetadataAssetDetailContract[],
  scopeClassifications?: readonly string[]
): MetadataAssetDetailContract[] {
  if (!scopeClassifications?.length) return rows;
  const allowed = new Set(scopeClassifications);
  return rows.filter((row) => allowed.has(row.classification));
}

/** Exact id/name/fqn hits, ignoring anonymous classification scope. */
export function listExactMetadataAssets(
  query: string,
  packId: string = DEFAULT_CONTEXT_PACK_ID
): MetadataAssetSummaryContract[] {
  return findExactPublicAssetMatches(loadAssetsForPack(packId), query).map(
    toSummary
  );
}

function toLineageNode(
  asset: MetadataAssetDetailContract
): MetadataLineageNode {
  return {
    id: asset.id,
    label: asset.name,
    type: asset.assetType.toLowerCase() as MetadataLineageNode["type"],
  };
}

function uniqueLineageNodes(
  nodes: readonly MetadataLineageNode[]
): MetadataLineageNode[] {
  const seen = new Set<string>();
  return nodes.filter((node) => {
    if (seen.has(node.id)) return false;
    seen.add(node.id);
    return true;
  });
}

/** Search pack assets without classification scope (for access / scope derivation). */
export function searchMetadataAssetsUnscoped(
  params: Omit<ListMetadataParams, "scopeClassifications" | "page"> & {
    limit?: number;
  } = {}
): MetadataAssetSummaryContract[] {
  const q = params.q?.trim().toLowerCase() ?? "";
  const typeFilter = params.type?.trim();
  const packId = params.packId ?? DEFAULT_CONTEXT_PACK_ID;
  const limit = params.limit ?? 20;

  let rows = loadAssetsForPack(packId);
  if (q.length > 0) {
    rows = matchPublicAssets(rows, q, { includeId: true });
  }
  if (typeFilter) {
    rows = rows.filter(
      (row) => row.assetType.toLowerCase() === typeFilter.toLowerCase()
    );
  }
  return rows.slice(0, limit).map(toSummary);
}

export function listMetadataAssets(
  params: ListMetadataParams = {}
): ListMetadataResult {
  const q = params.q?.trim().toLowerCase() ?? "";
  const typeFilter = params.type?.trim();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(200, Math.max(1, params.pageSize ?? PAGE_SIZE));
  const packId = params.packId ?? DEFAULT_CONTEXT_PACK_ID;

  let rows = loadAssetsForPack(packId);
  if (q.length > 0) {
    const exactHits = findExactPublicAssetMatches(rows, q);
    rows =
      exactHits.length > 0
        ? applyClassificationScope(exactHits, params.scopeClassifications)
        : matchPublicAssets(
            applyClassificationScope(rows, params.scopeClassifications),
            q,
            { includeId: false }
          );
  } else {
    rows = applyClassificationScope(rows, params.scopeClassifications);
  }
  if (typeFilter) {
    rows = rows.filter(
      (row) => row.assetType.toLowerCase() === typeFilter.toLowerCase()
    );
  }

  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    data: rows.slice(start, start + pageSize).map(toSummary),
    pagination: {
      page: safePage,
      pageSize,
      total,
      totalPages,
    },
  };
}

export function listAllMetadataSummaries(
  packId = DEFAULT_CONTEXT_PACK_ID
): MetadataAssetSummaryContract[] {
  return loadAssetsForPack(packId).map(toSummary);
}

export function getMetadataAsset(
  assetId: string,
  packId = DEFAULT_CONTEXT_PACK_ID
): MetadataAssetDetailContract | null {
  return loadAssetsForPack(packId).find((a) => a.id === assetId) ?? null;
}

export function resolveMetadataLineage(
  assetId: string,
  packId = DEFAULT_CONTEXT_PACK_ID
) {
  const asset = getMetadataAsset(assetId, packId);
  if (!asset) return null;

  const all = loadAssetsForPack(packId);
  const upstream = asset.upstreamIds
    .map((id) => all.find((a) => a.id === id))
    .filter((a): a is MetadataAssetDetailContract => a != null)
    .map(toSummary);
  const downstream = asset.downstreamIds
    .map((id) => all.find((a) => a.id === id))
    .filter((a): a is MetadataAssetDetailContract => a != null)
    .map(toSummary);

  const upstreamAssets = upstream
    .map((u) => all.find((a) => a.id === u.id))
    .filter((a): a is MetadataAssetDetailContract => a != null);
  const downstreamAssets = downstream
    .map((d) => all.find((a) => a.id === d.id))
    .filter((a): a is MetadataAssetDetailContract => a != null);

  const nodes = uniqueLineageNodes([
    ...upstreamAssets.map(toLineageNode),
    toLineageNode(asset),
    ...downstreamAssets.map(toLineageNode),
  ]);
  const nodeMap = new Map(nodes.map((node) => [node.id, node]));

  const edges = [
    ...asset.upstreamIds.map((source) => ({
      source,
      target: asset.id,
    })),
    ...asset.downstreamIds.map((target) => ({
      source: asset.id,
      target,
    })),
  ].filter((edge) => nodeMap.has(edge.source) && nodeMap.has(edge.target));

  const sortedLineage = topologicalSort(
    nodes.map((node) => node.id),
    edges
  );
  const dependencyOrder =
    sortedLineage.status === "sorted"
      ? sortedLineage.order
          .map((nodeId) => nodeMap.get(nodeId))
          .filter((node): node is MetadataLineageNode => node != null)
      : [];
  const cycleError =
    sortedLineage.status === "cycle"
      ? {
          message:
            "Lineage contains a cycle. Dependency order is unavailable until the cycle is fixed.",
          nodeIds: sortedLineage.cyclicNodeIds,
        }
      : null;

  return {
    asset,
    upstream,
    downstream,
    nodes,
    edges,
    dependencyOrder,
    cycleError,
  };
}

/** Reset cache for tests */
export function resetMetadataCache(): void {
  resetContextPackCache();
}
