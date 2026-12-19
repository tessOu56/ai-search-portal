import {
  buildNxPlaygroundEventPortalPath,
  type NxPlaygroundEventCollectorContract,
  type NxPlaygroundEventLocale,
  type NxPlaygroundEventSourcesProvenance,
  type NxPlaygroundOfficialLinkResolution,
  parseNxPlaygroundEventSourcesFile,
  resolveNxPlaygroundOfficialUrl,
  sanitizeNxPlaygroundEventId,
} from "@ai-search-portal/contracts";

import { buildEventPortalUrl } from "../../../config/deployment-urls.mjs";
import { getBundledContextPackFile } from "./context-pack-loader.server";

const PACK_ID = "ecosystem-glossary";
const FILE_NAME = "nx-playground-event-sources.json";

let cached:
  | {
      provenance: NxPlaygroundEventSourcesProvenance;
      byId: Map<string, NxPlaygroundEventCollectorContract>;
    }
  | undefined;

function loadNxPlaygroundEventSources() {
  if (cached) return cached;
  const raw = getBundledContextPackFile(PACK_ID, FILE_NAME);
  if (raw === undefined) {
    throw new Error(
      `Missing ${PACK_ID}/${FILE_NAME} in context-pack bundle — add file under content/context-packs/`
    );
  }
  const file = parseNxPlaygroundEventSourcesFile(raw);
  const byId = new Map(file.collectors.map((c) => [c.id, c]));
  cached = { provenance: file.provenance, byId };
  return cached;
}

export function getNxPlaygroundEventSourcesProvenance():
  NxPlaygroundEventSourcesProvenance | undefined {
  return loadNxPlaygroundEventSources().provenance;
}

export type ResolveNxPlaygroundEventCollectorOptions = {
  eventId?: string;
  eventLocale?: NxPlaygroundEventLocale;
  officialUrl?: string;
};

export type NxPlaygroundEventCollectorViewModel = {
  eventPortalUrl: string;
  officialLink: NxPlaygroundOfficialLinkResolution;
  provenance: NxPlaygroundEventSourcesProvenance;
};

export function resolveNxPlaygroundEventCollector(
  collectorId: string,
  options: ResolveNxPlaygroundEventCollectorOptions = {}
):
  | ({
      status: "resolved";
      collector: NxPlaygroundEventCollectorContract;
    } & NxPlaygroundEventCollectorViewModel)
  | ({
      status: "unknown";
      collectorId: string;
    } & NxPlaygroundEventCollectorViewModel) {
  const { byId, provenance } = loadNxPlaygroundEventSources();
  const trimmedId = collectorId.trim();
  const collector = byId.get(trimmedId);
  const sanitizedEventId = sanitizeNxPlaygroundEventId(options.eventId);
  const eventLocale = options.eventLocale ?? "zh-TW";

  const fallbackPortalPath = `/zh-TW/events?collector=${encodeURIComponent(trimmedId)}`;
  const eventPortalPath = collector
    ? buildNxPlaygroundEventPortalPath(
        sanitizedEventId,
        eventLocale,
        collector.eventPortalPath
      )
    : fallbackPortalPath;
  const eventPortalUrl = buildEventPortalUrl(eventPortalPath);

  if (!collector) {
    return {
      status: "unknown",
      collectorId: trimmedId,
      eventPortalUrl,
      officialLink: {
        href: buildEventPortalUrl(fallbackPortalPath),
        kind: "venue",
      },
      provenance,
    };
  }

  const officialLink = resolveNxPlaygroundOfficialUrl(
    options.officialUrl,
    collector.allowedOfficialHosts,
    collector.officialVenueUrl
  );

  return {
    status: "resolved",
    collector,
    eventPortalUrl,
    officialLink,
    provenance,
  };
}
