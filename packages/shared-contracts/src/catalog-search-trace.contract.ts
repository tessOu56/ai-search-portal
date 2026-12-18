/**
 * BFF catalog search trace contract (cross-layer timeout case study).
 */

import { z } from "zod";

import { chatRequestIdSchema } from "./chat-request-id.js";

export const catalogSearchTraceLayerSchema = z.enum([
  "browser",
  "bff_middleware",
  "upstream_adapter",
]);

export const catalogSearchTraceHopSchema = z.object({
  layer: catalogSearchTraceLayerSchema,
  event: z.string().min(1),
  atMs: z.number().nonnegative(),
  detail: z.string().optional(),
});

export const catalogSearchOutcomeSchema = z.enum([
  "ok",
  "degraded",
  "upstream_timeout",
]);

export const catalogSearchBffRowSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  source: z.enum(["upstream", "local_fallback"]),
});

export const catalogSearchBffResponseSchema = z.object({
  data: z.object({
    requestId: chatRequestIdSchema,
    query: z.string(),
    outcome: catalogSearchOutcomeSchema,
    results: z.array(catalogSearchBffRowSchema),
    stageTimingsMs: z.object({
      middleware: z.number().nonnegative(),
      upstream: z.number().nonnegative(),
      fallback: z.number().nonnegative(),
      total: z.number().nonnegative(),
    }),
    trace: z.array(catalogSearchTraceHopSchema).min(1),
  }),
});

export type CatalogSearchBffRow = z.infer<typeof catalogSearchBffRowSchema>;

export type CatalogSearchBffResponse = z.infer<
  typeof catalogSearchBffResponseSchema
>;

export type CatalogSearchTraceHop = z.infer<typeof catalogSearchTraceHopSchema>;

export const searchTimeoutIncidentRowSchema = z.object({
  mode: z.enum(["before_fix", "after_fix"]),
  requestId: chatRequestIdSchema,
  outcome: catalogSearchOutcomeSchema,
  stageTimingsMs:
    catalogSearchBffResponseSchema.shape.data.shape.stageTimingsMs,
  bffDeadlineMs: z.number().positive(),
  upstreamInjectMs: z.number().nonnegative(),
  upstreamTimeoutMs: z.number().positive(),
  observedWaitMs: z.number().nonnegative(),
});

export const searchTimeoutIncidentArtifactSchema = z.object({
  generatedAt: z.string().min(1),
  nodeVersion: z.string().min(1),
  command: z.string().min(1),
  fixtureRequestId: chatRequestIdSchema,
  rows: z.array(searchTimeoutIncidentRowSchema).length(2),
});

export type SearchTimeoutIncidentArtifact = z.infer<
  typeof searchTimeoutIncidentArtifactSchema
>;
