import { z } from "zod";

export const nxPlaygroundEventSourcesProvenanceSchema = z.object({
  sourceApp: z.literal("nx-playground-event-portal"),
  mirrorIndexedAt: z.string().datetime(),
  updateCadenceNote: z.string().min(1),
});

export type NxPlaygroundEventSourcesProvenance = z.infer<
  typeof nxPlaygroundEventSourcesProvenanceSchema
>;

export const nxPlaygroundEventCollectorSchema = z.object({
  id: z.string().min(1),
  displayNameEn: z.string().min(1),
  displayNameZh: z.string().min(1),
  dataOrigin: z.string().min(1),
  refreshSchedule: z.string().min(1),
  lastIndexedAt: z.string().datetime(),
  /** Path + query under EVENT_PORTAL_BASE_URL (locale-prefixed). */
  eventPortalPath: z.string().min(1),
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

export function parseNxPlaygroundEventSourcesFile(
  data: unknown
): NxPlaygroundEventSourcesFile {
  return nxPlaygroundEventSourcesFileSchema.parse(data);
}
