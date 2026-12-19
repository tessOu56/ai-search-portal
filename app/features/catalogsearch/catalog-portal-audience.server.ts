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

function metadataHref(
  assetId: string,
  packId: string,
  options?: { catQ?: string; catTask?: string; catAudience?: string }
): string {
  const sp = new URLSearchParams();
  sp.set("pack", packId);
  const catQ = options?.catQ;
  if (catQ) {
    sp.set("catQ", catQ);
    sp.set("catPack", packId);
  }
  if (options?.catTask) sp.set("catTask", options.catTask);
  if (options?.catAudience) sp.set("catAudience", options.catAudience);
  const qs = sp.toString();
  return `/metadata/${assetId}?${qs}`;
}

export function resolvePortalAudienceHighlights(
  packId: string,
  audience: PortalAudience,
  catalogQuery?: string,
  journeyTask?: string
): PortalAudienceHighlights | null {
  if (packId !== METALCRAFT_PACK) return null;
  const aggregate = getMetadataAsset(AGGREGATE_ID, packId);
  const publicApi = getMetadataAsset(PUBLIC_API_ID, packId);
  const catQ = catalogQuery?.trim() || "每日訂單";
  const catMeta = {
    catQ,
    catTask: journeyTask ?? "daily-orders",
    catAudience: audience === "external-partners" ? audience : undefined,
  };

  return {
    audience,
    packId,
    aggregateAssetId: AGGREGATE_ID,
    publicApiAssetId: PUBLIC_API_ID,
    aggregateProfile: aggregate?.aggregateCatalogProfile,
    publicApiProfile: publicApi?.publicPartnerApiProfile,
    aggregateHref: metadataHref(AGGREGATE_ID, packId, catMeta),
    publicApiHref: metadataHref(PUBLIC_API_ID, packId, catMeta),
    lineageHref: metadataHref(AGGREGATE_ID, packId, catMeta),
    accessRequestsHref: "/my-apis?sessionRole=requester",
    demoSignInHref: `/login?next=${encodeURIComponent(
      `/catalog-search?q=${encodeURIComponent(catQ)}&pack=${packId}&task=${journeyTask ?? "daily-orders"}${audience === "external-partners" ? "&audience=external-partners" : ""}`
    )}`,
  };
}
