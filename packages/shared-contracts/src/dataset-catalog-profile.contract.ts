/**
 * Enterprise dataset catalog profile — governance fields surfaced on dataset detail.
 */

import { z } from "zod";

export const datasetAuthoritativeTableSchema = z.object({
  schemaName: z.string(),
  tableName: z.string(),
  fqn: z.string(),
});

export const datasetRefreshCadenceSchema = z.object({
  scheduleLabel: z.string(),
  slaLabel: z.string(),
  lastRefreshedAt: z.string(),
  provenanceJobId: z.string(),
});

export const datasetRowGrainSchema = z.object({
  summary: z.string(),
  primaryKeyColumns: z.array(z.string()).min(1),
});

export const datasetAccessPolicyProfileSchema = z.object({
  directQueryRoles: z.array(z.string()),
  requestRequiredRoles: z.array(z.string()),
  requestPath: z.string(),
  approvalQueueLabel: z.string(),
});

export const datasetCatalogProfileSchema = z.object({
  authoritativeTable: datasetAuthoritativeTableSchema,
  refreshCadence: datasetRefreshCadenceSchema,
  rowGrain: datasetRowGrainSchema,
  accessPolicy: datasetAccessPolicyProfileSchema,
});

export type DatasetCatalogProfileContract = z.infer<
  typeof datasetCatalogProfileSchema
>;
