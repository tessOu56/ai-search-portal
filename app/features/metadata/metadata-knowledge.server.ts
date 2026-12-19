/**
 * Metadata search knowledge bridge.
 * A text query or an industry facet loads matching glossary / narrative hits
 * and resolves glossary related assets so a term opens its definition and tables.
 */

import type {
  KnowledgeChunkContract,
  KnowledgeMaterial,
  KnowledgeProductType,
} from "@ai-search-portal/contracts";

import { searchKnowledge } from "~/services/knowledge-search.server";
import { getMetadataAsset } from "~/services/metadata.server";

import type {
  MetadataKnowledgeHit,
  MetadataRelatedAsset,
} from "./metadata-knowledge";

export type MetadataKnowledgeQuery = {
  query: string;
  packId: string;
  material?: KnowledgeMaterial;
  standard?: string;
  productType?: KnowledgeProductType;
  auctionEligible?: boolean;
};

function relatedAssetsFor(
  hit: KnowledgeChunkContract,
  packId: string
): MetadataRelatedAsset[] {
  if (hit.kind !== "glossary") return [];
  const related: MetadataRelatedAsset[] = [];
  for (const ref of hit.refs) {
    const asset = getMetadataAsset(ref, packId);
    if (!asset) continue;
    related.push({
      id: asset.id,
      name: asset.name,
      href: `/metadata/${encodeURIComponent(asset.id)}?pack=${encodeURIComponent(packId)}`,
    });
  }
  return related;
}

export function loadMetadataKnowledgeHits(
  input: MetadataKnowledgeQuery
): MetadataKnowledgeHit[] {
  const query = input.query.trim();
  const facetActive =
    Boolean(input.material) ||
    Boolean(input.standard) ||
    Boolean(input.productType) ||
    Boolean(input.auctionEligible);
  if (!facetActive && query.length === 0) return [];

  const hits = searchKnowledge({
    q: query.length > 0 ? query : undefined,
    packId: input.packId,
    material: input.material,
    standard: input.standard,
    productType: input.productType,
    auctionEligible: input.auctionEligible,
    limit: facetActive ? 4 : 6,
  }).data;

  return hits.map((hit) => ({
    ...hit,
    relatedAssets: relatedAssetsFor(hit, input.packId),
  }));
}
