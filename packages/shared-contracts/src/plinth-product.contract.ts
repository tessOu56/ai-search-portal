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

/** Pack fixture: content/context-packs/<pack>/plinth-products.json */
export const plinthProductsFileSchema = z.array(plinthProductMirrorSchema);
