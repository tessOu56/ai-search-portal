import type { CatalogSearchViewModel } from "./catalog-search.types";
import type { EnterpriseCatalogState } from "./enterprise-catalog-state";

export type CatalogPrimaryVerdictKind =
  "accessible" | "restricted_found" | "related_docs_only" | "empty";

export type CatalogPrimaryVerdict =
  | { kind: "accessible"; usableCount: number }
  | {
      kind: "restricted_found";
      restrictedCount: number;
      headlineAssetName: string;
      assetId: string;
    }
  | { kind: "related_docs_only"; documentCount: number; query: string }
  | { kind: "empty"; query: string };

function countUsableStructuredAssets(model: CatalogSearchViewModel): number {
  const metadata = model.sourceCounts?.metadata ?? 0;
  const plinth = model.sourceCounts?.plinth ?? 0;
  const catalog = model.sourceCounts?.catalog ?? 0;
  return metadata + plinth + catalog;
}

/**
 * Mutually exclusive primary headline for enterprise catalog search.
 * Loading / timeout / route errors are handled outside this helper.
 */
export function resolveCatalogPrimaryVerdict(
  model: CatalogSearchViewModel,
  enterpriseState: EnterpriseCatalogState | null | undefined
): CatalogPrimaryVerdict | null {
  const query = model.query.trim();
  const usable = countUsableStructuredAssets(model);

  if (usable > 0) {
    return { kind: "accessible", usableCount: usable };
  }

  if (enterpriseState?.kind === "access_restricted") {
    return {
      kind: "restricted_found",
      restrictedCount: 1,
      headlineAssetName: enterpriseState.asset.name,
      assetId: enterpriseState.asset.id,
    };
  }

  if (enterpriseState?.kind === "related_documentation") {
    return {
      kind: "related_docs_only",
      documentCount: enterpriseState.documentCount,
      query: enterpriseState.query,
    };
  }

  if (enterpriseState?.kind === "asset_not_found") {
    return { kind: "empty", query: enterpriseState.query };
  }

  if (!query) return null;

  if (enterpriseState?.kind === "product_scope_no_live_warehouse") {
    return { kind: "related_docs_only", documentCount: 0, query };
  }

  return { kind: "empty", query };
}

export function shouldSuppressCatalogEmptyTable(
  verdict: CatalogPrimaryVerdict | null
): boolean {
  if (!verdict) return false;
  return (
    verdict.kind === "restricted_found" || verdict.kind === "related_docs_only"
  );
}
