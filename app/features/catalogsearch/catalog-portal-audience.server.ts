import type {
  AggregateCatalogProfileContract,
  PortalAudience,
  PublicPartnerApiProfileContract,
} from "@ai-search-portal/contracts";

import { getMetadataAsset } from "~/services/metadata.server";

export type PortalAudienceHighlights = {
  audience: PortalAudience;
  packId: string;
  aggregateAssetId: string;
  publicApiAssetId: string;
  aggregateProfile?: AggregateCatalogProfileContract;
  publicApiProfile?: PublicPartnerApiProfileContract;
  aggregateHref: string;
  publicApiHref: string;
  lineageHref: string;
  accessRequestsHref: string;
  demoSignInHref: string;
};

const METALCRAFT_PACK = "metalcraft-studio";
const AGGREGATE_ID = "agg-daily-orders-summary";
const PUBLIC_API_ID = "api-orders-status-public";

function metadataHref(assetId: string, packId: string, catQ?: string): string {
  const sp = new URLSearchParams();
  sp.set("pack", packId);
  if (catQ) {
    sp.set("catQ", catQ);
    sp.set("catPack", packId);
  }
  const qs = sp.toString();
  return `/metadata/${assetId}?${qs}`;
}

export function resolvePortalAudienceHighlights(
  packId: string,
  audience: PortalAudience,
  catalogQuery?: string
): PortalAudienceHighlights | null {
  if (packId !== METALCRAFT_PACK) return null;
  const aggregate = getMetadataAsset(AGGREGATE_ID, packId);
  const publicApi = getMetadataAsset(PUBLIC_API_ID, packId);
  const catQ = catalogQuery?.trim() || "每日訂單";

  return {
    audience,
    packId,
    aggregateAssetId: AGGREGATE_ID,
    publicApiAssetId: PUBLIC_API_ID,
    aggregateProfile: aggregate?.aggregateCatalogProfile,
    publicApiProfile: publicApi?.publicPartnerApiProfile,
    aggregateHref: metadataHref(AGGREGATE_ID, packId, catQ),
    publicApiHref: metadataHref(PUBLIC_API_ID, packId, catQ),
    lineageHref: metadataHref(AGGREGATE_ID, packId, catQ),
    accessRequestsHref: "/my-apis?sessionRole=requester",
    demoSignInHref: `/login?next=${encodeURIComponent(
      `/catalog-search?q=${encodeURIComponent(catQ)}&pack=${packId}&task=daily-orders`
    )}`,
  };
}
