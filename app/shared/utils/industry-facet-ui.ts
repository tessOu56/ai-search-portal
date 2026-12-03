/** Industry hallmark / commerce facet UI is only meaningful on this pack. */
export const INDUSTRY_FACET_PACK_ID = "metalcraft-studio";

export function packShowsIndustryFacetUi(packId: string | undefined): boolean {
  return packId === INDUSTRY_FACET_PACK_ID;
}

export function hasIndustryFacetOptions(facets?: {
  materials: string[];
  standards: string[];
  productTypes: string[];
  auctionEligible: boolean;
}): boolean {
  if (!facets) return false;
  return (
    facets.materials.length > 0 ||
    facets.standards.length > 0 ||
    facets.productTypes.length > 0 ||
    facets.auctionEligible
  );
}
