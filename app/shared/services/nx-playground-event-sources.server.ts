import {
  type NxPlaygroundEventCollectorContract,
  type NxPlaygroundEventSourcesProvenance,
  parseNxPlaygroundEventSourcesFile,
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

export function resolveNxPlaygroundEventCollector(collectorId: string):
  | {
      status: "resolved";
      collector: NxPlaygroundEventCollectorContract;
      eventPortalUrl: string;
      provenance: NxPlaygroundEventSourcesProvenance;
    }
  | {
      status: "unknown";
      collectorId: string;
      eventPortalUrl: string;
      provenance: NxPlaygroundEventSourcesProvenance;
    } {
  const { byId, provenance } = loadNxPlaygroundEventSources();
  const collector = byId.get(collectorId.trim());
  const fallbackUrl = buildEventPortalUrl(
    `/zh-TW/events?collector=${encodeURIComponent(collectorId.trim())}`
  );
  if (!collector) {
    return {
      status: "unknown",
      collectorId: collectorId.trim(),
      eventPortalUrl: fallbackUrl,
      provenance,
    };
  }
  return {
    status: "resolved",
    collector,
    eventPortalUrl: buildEventPortalUrl(collector.eventPortalPath),
    provenance,
  };
}
