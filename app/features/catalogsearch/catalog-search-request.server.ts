import type { PortalAudience } from "@ai-search-portal/contracts";
import {
  type NxPlaygroundEventLocale,
  parseNxPlaygroundEventLocale,
  sanitizeNxPlaygroundEventId,
} from "@ai-search-portal/contracts";

import { resolveJourneyPortalAudience } from "./catalog-journey";
import type { CatalogSearchIntent } from "./catalog-search.types";
import {
  type CatalogSearchExecutionState,
  parseCatalogSearchExecutionParam,
} from "./catalog-search-execution";

export type CatalogSearchRequestParams = {
  query: string;
  type?: string;
  page: number;
  intent?: CatalogSearchIntent;
  productId?: string;
  plinthSource?: string;
  eventSource?: string;
  /** nx-playground deep link: return to `/<locale>/events/<eventId>`. */
  nxEventId?: string;
  nxEventLocale: NxPlaygroundEventLocale;
  /** nx-playground official exhibition page (https + collector host allowlist). */
  nxOfficialUrl?: string;
  portalAudience: PortalAudience;
  journeyTask?: string;
  catalogExecution?: CatalogSearchExecutionState | null;
};

function optionalSearchParam(
  searchParams: URLSearchParams,
  key: string
): string | undefined {
  const raw = searchParams.get(key)?.trim();
  return raw ? raw : undefined;
}

function parseCatalogSearchIntent(
  intentParam: string | null
): CatalogSearchIntent | undefined {
  if (intentParam === "ai-fallback" || intentParam === "manual") {
    return intentParam;
  }
  return undefined;
}

/** Shared URL → loader params for /catalog-search, /en/search, and embed.search. */
export function parseCatalogSearchRequest(
  searchParams: URLSearchParams
): CatalogSearchRequestParams {
  const page = Number(searchParams.get("page") ?? "1");
  return {
    query: searchParams.get("q") ?? "",
    type: optionalSearchParam(searchParams, "type"),
    page: Number.isFinite(page) ? page : 1,
    intent: parseCatalogSearchIntent(searchParams.get("intent")),
    productId: optionalSearchParam(searchParams, "productId"),
    plinthSource: optionalSearchParam(searchParams, "source"),
    eventSource: optionalSearchParam(searchParams, "eventSource"),
    nxEventId: sanitizeNxPlaygroundEventId(
      optionalSearchParam(searchParams, "eventId")
    ),
    nxEventLocale: parseNxPlaygroundEventLocale(
      optionalSearchParam(searchParams, "eventLocale")
    ),
    nxOfficialUrl: optionalSearchParam(searchParams, "officialUrl"),
    portalAudience: resolveJourneyPortalAudience(
      optionalSearchParam(searchParams, "task"),
      searchParams.get("audience")
    ),
    journeyTask: optionalSearchParam(searchParams, "task"),
    catalogExecution: parseCatalogSearchExecutionParam(
      searchParams.get("catalogExec")
    ),
  };
}
