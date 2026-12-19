import type { CatalogSearchViewModel } from "./catalog-search.types";

const PRODUCT_QUERY =
  /925|999|950|14k|18k|銀|金|銅|戒指|鍛造|拍賣|auction|sterling|silver|gold|plinth|商品|體驗|hallmark/i;

/**
 * Material / auction facets belong to product browsing, not order-count tasks.
 */
export function showCatalogIndustryFacets(
  model: CatalogSearchViewModel
): boolean {
  if (
    model.activeMaterial ||
    model.activeStandard ||
    model.activeProductType ||
    model.activeAuctionEligible
  ) {
    return true;
  }
  if ((model.sourceCounts?.plinth ?? 0) > 0) return true;
  if (model.results.some((row) => row.source === "plinth")) return true;
  return PRODUCT_QUERY.test(model.query);
}
