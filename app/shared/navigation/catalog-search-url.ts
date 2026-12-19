/**
 * URL contract for /catalog-search — single source of truth.
 *
 * Contract (see docs/product/interface-roadmap.md §4 and T-2026-017 acceptance):
 *   /catalog-search ?q= ?type= ?page= ?material= ?standard= ?productType= ?auctionEligible=
 * - `q` omitted when empty
 * - `type` omitted when unset (= All)
 * - `page` omitted when 1 (canonical URLs never carry page=1)
 * - `material` / `standard` — industry facet filters for knowledge rows
 * - `productType` / `auctionEligible` — commerce facets (Plinth-aligned)
 *
 * Consumers: CatalogSearchPanel (filters/pagination links), the virtualized
 * dictionary view (basePath override), and the AI dual-path (AiFallbackPanel /
 * any AI→manual prefill link). All MUST build URLs through this helper so the
 * AI path and the manual path stay on the same contract.
 */
export type CatalogSearchUrlParams = {
  q?: string;
  type?: string;
  page?: number;
  /** Preserves AI→manual degradation context (interface-roadmap R2). */
  intent?: "ai-fallback" | "manual";
  /** Context pack id (e.g. enterprise-mau for orders assets). */
  pack?: string;
  /** Knowledge industry material facet (e.g. sterling_silver). */
  material?: string;
  /** Industry hallmark / karat code (e.g. 925, 18K, Au750). */
  standard?: string;
  /** Commerce product type (experience | physical | …). */
  productType?: string;
  /** When true, filter to auction-eligible knowledge chunks. */
  auctionEligible?: boolean;
  /** Forces public-tier visibility (anonymous-safe embed deep links). */
  scope?: "public";
  /** Canonical Plinth product id (`?productId=`). */
  productId?: string;
  /** Provenance marker from storefront (e.g. `plinth`). */
  source?: string;
  /** Guided journey marker (e.g. `daily-orders` on the metalcraft-studio path). */
  task?: string;
  /** Portal entry audience (`internal-ops` default, `external-partners` for partner API docs). */
  audience?: "internal-ops" | "external-partners";
  /** nx-playground collector id when `source=nx-playground`. */
  eventSource?: string;
};

function setSearchParam(
  sp: URLSearchParams,
  key: string,
  value: string | undefined
) {
  if (value) sp.set(key, value);
}

export function catalogSearchParamsToQuery(
  params: CatalogSearchUrlParams
): URLSearchParams {
  const sp = new URLSearchParams();
  setSearchParam(sp, "q", params.q);
  setSearchParam(sp, "type", params.type);
  setSearchParam(sp, "intent", params.intent);
  setSearchParam(sp, "pack", params.pack);
  setSearchParam(sp, "material", params.material);
  setSearchParam(sp, "standard", params.standard);
  setSearchParam(sp, "productType", params.productType);
  if (params.auctionEligible) sp.set("auctionEligible", "true");
  if (params.scope === "public") sp.set("scope", "public");
  setSearchParam(sp, "productId", params.productId);
  setSearchParam(sp, "source", params.source);
  setSearchParam(sp, "task", params.task);
  if (params.audience && params.audience !== "internal-ops") {
    sp.set("audience", params.audience);
  }
  setSearchParam(sp, "eventSource", params.eventSource);
  if (params.page !== undefined && params.page > 1) {
    sp.set("page", String(params.page));
  }
  return sp;
}

export function buildCatalogSearchUrl(
  params: CatalogSearchUrlParams = {},
  basePath = "/catalog-search"
): string {
  const qs = catalogSearchParamsToQuery(params).toString();
  return qs ? `${basePath}?${qs}` : basePath;
}
