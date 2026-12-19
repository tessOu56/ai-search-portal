import { resolveNxPlaygroundEventCollector } from "~/shared/services/nx-playground-event-sources.server";

import type { CatalogSearchParams } from "./catalog-search.server";
import type { CatalogSearchViewModel } from "./catalog-search.types";

export function buildNxPlaygroundEventSourceViewModel(
  params: CatalogSearchParams & { packId: string; page: number }
): CatalogSearchViewModel {
  const eventSource = params.eventSource?.trim() ?? "";
  const resolved = resolveNxPlaygroundEventCollector(eventSource, {
    eventId: params.nxEventId,
    eventLocale: params.nxEventLocale ?? "zh-TW",
    officialUrl: params.nxOfficialUrl,
  });
  const page = Math.max(1, params.page ?? 1);

  return {
    phase: "placeholder",
    query: params.query?.trim() ?? "",
    intent: params.intent,
    filters: [],
    results: [],
    pagination: {
      page,
      pageSize: 5,
      total: 0,
      totalPages: 1,
    },
    sourceCounts: {
      metadata: 0,
      catalog: 0,
      knowledge: 0,
      plinth: 0,
    },
    assetMatch: { status: "none", exactAssetId: null },
    relatedSuggestions: [],
    knowledgeResults: [],
    packId: params.packId,
    scopePublic: params.scopePublic,
    journeyTask: params.journeyTask,
    nxPlaygroundEventSource: resolved,
  };
}
