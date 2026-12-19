import type { KnowledgeChunkContract } from "~/shared/contracts";

export type MetadataRelatedAsset = {
  id: string;
  name: string;
  href: string;
};

export type MetadataKnowledgeHit = KnowledgeChunkContract & {
  relatedAssets: MetadataRelatedAsset[];
};
