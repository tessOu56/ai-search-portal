import {
  parsePortalAudience,
  PORTAL_AUDIENCE_DEFAULT,
  type PortalAudience,
} from "@ai-search-portal/contracts";

export const METALCRAFT_PACK_ID = "metalcraft-studio";

export const CATALOG_JOURNEY_TASK = {
  dailyOrders: "daily-orders",
  ordersIntegrate: "orders-integrate",
  orderDetail: "order-detail",
} as const;

/** Default portal audience when `audience` is omitted from the URL. */
export function resolveJourneyPortalAudience(
  journeyTask: string | undefined,
  audienceParam: string | null | undefined
): PortalAudience {
  if (audienceParam?.trim()) {
    return parsePortalAudience(audienceParam);
  }
  if (journeyTask === CATALOG_JOURNEY_TASK.ordersIntegrate) {
    return "external-partners";
  }
  return PORTAL_AUDIENCE_DEFAULT;
}

export function isMetalcraftPack(packId: string | undefined): boolean {
  return packId === METALCRAFT_PACK_ID;
}

export function showMetalcraftTaskStrip(
  packId: string | undefined,
  journeyTask: string | undefined
): boolean {
  return isMetalcraftPack(packId) && Boolean(journeyTask?.trim());
}

/** Canonical redirect when integrate journey omits explicit audience. */
export function ordersIntegrateAudienceRedirectPath(
  requestUrl: string,
  journeyTask: string | undefined
): string | null {
  const url = new URL(requestUrl);
  if (journeyTask !== CATALOG_JOURNEY_TASK.ordersIntegrate) return null;
  if (url.searchParams.get("audience")?.trim()) return null;
  url.searchParams.set("audience", "external-partners");
  return `${url.pathname}${url.search}`;
}
