/**
 * Mirrored Plinth storefront products — public-tier catalog rows in context packs.
 * Authoritative commerce SSOT remains the Plinth storefront; portal holds a read-only mirror.
 */

import { z } from "zod";

import { knowledgeProductTypeSchema } from "./knowledge.contract.js";

export const plinthProductAvailabilitySchema = z.enum([
  "in_stock",
  "limited",
  "sold_out",
  "by_request",
]);

export type PlinthProductAvailability = z.infer<
  typeof plinthProductAvailabilitySchema
>;

export const plinthProductMirrorSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  productType: knowledgeProductTypeSchema,
  titleZh: z.string().min(1),
  titleEn: z.string().min(1),
  summaryZh: z.string().min(1),
  summaryEn: z.string().min(1),
  materials: z.array(z.string()).default([]),
  standards: z.array(z.string()).default([]),
  category: z.string().min(1),
  price: z.number().nonnegative(),
  currency: z.literal("TWD").default("TWD"),
  availability: plinthProductAvailabilitySchema,
  auctionEligible: z.boolean().default(false),
  /** Set when auctionEligible; illustrative for demo auctions. */
  auctionStatus: z.enum(["live", "upcoming", "none"]).default("none"),
  storefrontUrlEn: z.string().url(),
  storefrontUrlZhTw: z.string().url(),
  mirroredFrom: z.literal("plinth-storefront"),
  mirrorSourceUrl: z.string().url(),
  studioId: z.string().min(1),
  designerId: z.string().min(1),
  updatedAt: z.string().datetime(),
});

export type PlinthProductMirrorContract = z.infer<
  typeof plinthProductMirrorSchema
>;

/** Stable acceptance id for Plinth public catalog mirror checks. */
export const PLINTH_MIRROR_ACCEPTANCE_PRODUCT_ID = "prod-mat-2";

/** Cross-site deep link acceptance — Plinth → portal `?productId=`. */
export const PLINTH_PRODUCT_DEEPLINK_ACCEPTANCE_ID = "prod-phy-18";

export const plinthProductsProvenanceSchema = z.object({
  /** Path to the public catalog snapshot used for this mirror (relative or absolute). */
  sourcePath: z.string().min(1),
  /** metalcraft-platform git HEAD when the snapshot was read from a checkout; null for vendored-only. */
  metalcraftCommitSha: z.string().min(1).nullable(),
  /** When the upstream public catalog snapshot was generated (from bundle metadata). */
  snapshotGeneratedAt: z.string().datetime(),
  /** When this portal mirror file was last indexed by sync. */
  indexedAt: z.string().datetime(),
});

export type PlinthProductsProvenance = z.infer<
  typeof plinthProductsProvenanceSchema
>;

/** Pack fixture: content/context-packs/<pack>/plinth-products.json */
export const plinthProductsPackFileSchema = z.object({
  provenance: plinthProductsProvenanceSchema,
  products: z.array(plinthProductMirrorSchema).min(1),
});

export type PlinthProductsPackFile = z.infer<
  typeof plinthProductsPackFileSchema
>;

/** @deprecated Prefer {@link plinthProductsPackFileSchema} — legacy array-only fixtures. */
export const plinthProductsFileSchema = z.array(plinthProductMirrorSchema);

export function parsePlinthProductsPackFile(
  data: unknown
): PlinthProductsPackFile {
  return plinthProductsPackFileSchema.parse(data);
}

export function plinthProductsFromPackFile(
  file: PlinthProductsPackFile
): PlinthProductMirrorContract[] {
  return file.products;
}
