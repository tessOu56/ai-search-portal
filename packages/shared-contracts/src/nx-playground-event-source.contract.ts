import { z } from "zod";

export const nxPlaygroundEventSourcesProvenanceSchema = z.object({
  sourceApp: z.literal("nx-playground-event-portal"),
  mirrorIndexedAt: z.string().datetime(),
  updateCadenceNote: z.string().min(1),
});

export type NxPlaygroundEventSourcesProvenance = z.infer<
  typeof nxPlaygroundEventSourcesProvenanceSchema
>;

export const nxPlaygroundFreshnessModeSchema = z.enum([
  "demo_snapshot",
  "live_sync",
]);

export type NxPlaygroundFreshnessMode = z.infer<
  typeof nxPlaygroundFreshnessModeSchema
>;

const httpsUrlSchema = z
  .string()
  .url()
  .refine((value) => value.startsWith("https:"), {
    message: "officialVenueUrl must use https:",
  });

export const nxPlaygroundEventCollectorSchema = z
  .object({
    id: z.string().min(1),
    displayNameEn: z.string().min(1),
    displayNameZh: z.string().min(1),
    dataOrigin: z.string().min(1),
    refreshSchedule: z.string().min(1),
    /** Path + query under EVENT_PORTAL_BASE_URL (locale-prefixed). */
    eventPortalPath: z.string().min(1),
    officialVenueUrl: httpsUrlSchema,
    allowedOfficialHosts: z.array(z.string().min(1)).min(1),
    freshnessMode: nxPlaygroundFreshnessModeSchema,
    /** Reference date for bundled demo snapshot rows (not a live sync timestamp). */
    snapshotReferenceAt: z.string().datetime().optional(),
    /** Present only when a live sync job has written collector rows. */
    lastSyncedAt: z.string().datetime().optional(),
  })
  .superRefine((collector, ctx) => {
    if (collector.freshnessMode === "live_sync" && !collector.lastSyncedAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "live_sync collectors require lastSyncedAt",
        path: ["lastSyncedAt"],
      });
    }
  });

export type NxPlaygroundEventCollectorContract = z.infer<
  typeof nxPlaygroundEventCollectorSchema
>;

export const nxPlaygroundEventSourcesFileSchema = z.object({
  provenance: nxPlaygroundEventSourcesProvenanceSchema,
  collectors: z.array(nxPlaygroundEventCollectorSchema).min(1),
});

export type NxPlaygroundEventSourcesFile = z.infer<
  typeof nxPlaygroundEventSourcesFileSchema
>;

export const NX_PLAYGROUND_EVENT_SOURCE_ACCEPTANCE_ID = "nact-tokyo";

export const NX_PLAYGROUND_MUSEUM_COLLECTOR_IDS = [
  "tfam-official",
  "nact-tokyo",
  "huashan1914",
  "songshanculturalpark",
  "mori-art-museum",
  "teien-art-museum",
  "mot-tokyo",
  "2121-design-sight",
] as const;

export type NxPlaygroundMuseumCollectorId =
  (typeof NX_PLAYGROUND_MUSEUM_COLLECTOR_IDS)[number];

export const NX_PLAYGROUND_EVENT_ID_PATTERN = /^[a-zA-Z0-9_-]{1,120}$/;

export type NxPlaygroundEventLocale = "zh-TW" | "en";

export function parseNxPlaygroundEventSourcesFile(
  data: unknown
): NxPlaygroundEventSourcesFile {
  return nxPlaygroundEventSourcesFileSchema.parse(data);
}

export function sanitizeNxPlaygroundEventId(
  raw: string | undefined
): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  return NX_PLAYGROUND_EVENT_ID_PATTERN.test(trimmed) ? trimmed : undefined;
}

export function parseNxPlaygroundEventLocale(
  raw: string | undefined
): NxPlaygroundEventLocale {
  if (raw?.trim() === "en") return "en";
  return "zh-TW";
}

export function isNxPlaygroundOfficialHostAllowed(
  hostname: string,
  allowedOfficialHosts: readonly string[]
): boolean {
  const host = hostname.toLowerCase();
  return allowedOfficialHosts.some((allowed) => {
    const normalized = allowed.toLowerCase();
    return host === normalized || host.endsWith(`.${normalized}`);
  });
}

export type NxPlaygroundOfficialLinkResolution = {
  href: string;
  kind: "exhibition" | "venue";
};

export function resolveNxPlaygroundOfficialUrl(
  candidate: string | undefined,
  allowedOfficialHosts: readonly string[],
  officialVenueUrl: string
): NxPlaygroundOfficialLinkResolution {
  const raw = candidate?.trim();
  if (raw) {
    try {
      const url = new URL(raw);
      if (
        url.protocol === "https:" &&
        isNxPlaygroundOfficialHostAllowed(url.hostname, allowedOfficialHosts)
      ) {
        return { href: url.href, kind: "exhibition" };
      }
    } catch {
      // reject malformed URLs
    }
  }
  return { href: officialVenueUrl, kind: "venue" };
}

export function buildNxPlaygroundEventPortalPath(
  eventId: string | undefined,
  eventLocale: NxPlaygroundEventLocale,
  collectorEventPortalPath: string
): string {
  if (eventId) {
    return `/${eventLocale}/events/${eventId}`;
  }
  return collectorEventPortalPath;
}
