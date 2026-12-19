/**
 * Non-PII aggregate catalog assets — governance + synthetic samples for demos.
 */

import { z } from "zod";

export const aggregateSyntheticSampleRowSchema = z.object({
  /** Row label (e.g. date bucket). */
  label: z.string(),
  paidOrderCount: z.number().int().nonnegative(),
  /** Must be marked synthetic in UI copy. */
  isSynthetic: z.literal(true),
});

export const aggregateCatalogProfileSchema = z.object({
  /** zh-TW display title surfaced on detail. */
  displayNameZh: z.string(),
  displayNameEn: z.string(),
  responsibleTeam: z.string(),
  updateFrequency: z.string(),
  timezone: z.string(),
  countingUnit: z.string(),
  cancelRefundRules: z.string(),
  syntheticSamples: z.array(aggregateSyntheticSampleRowSchema).min(1),
});

export type AggregateSyntheticSampleRow = z.infer<
  typeof aggregateSyntheticSampleRowSchema
>;

export type AggregateCatalogProfileContract = z.infer<
  typeof aggregateCatalogProfileSchema
>;
