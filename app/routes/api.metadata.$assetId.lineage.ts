import type { LoaderFunctionArgs } from "react-router";

import {
  getMetadataAsset,
  resolveMetadataLineage,
} from "~/services/metadata.server";
import { metadataAssetVisibleToRequest } from "~/services/metadata-scope.server";
import { rejectIfRateLimited } from "~/services/route-guard.server";
import { metadataLineageResponseSchema } from "~/shared/contracts";
import { resolveActivePackId } from "~/shared/services/context-pack-loader.server";

/**
 * GET /api/metadata/:assetId/lineage — mirrors Hono reference (T-186).
 */
export function loader({ request, params }: LoaderFunctionArgs) {
  const limited = rejectIfRateLimited(request, "metadata");
  if (limited) return limited;

  const assetId = params.assetId;
  if (!assetId || assetId === "access-requests") {
    return Response.json({ error: "Asset not found" }, { status: 404 });
  }

  const url = new URL(request.url);
  const packId = resolveActivePackId({
    packQuery: url.searchParams.get("pack"),
    cookieHeader: request.headers.get("Cookie"),
    envPack: process.env.CONTEXT_PACK ?? null,
  });

  const asset = getMetadataAsset(assetId, packId);
  if (!asset || !metadataAssetVisibleToRequest(request, asset.classification)) {
    return Response.json({ error: "Asset not found" }, { status: 404 });
  }

  const lineage = resolveMetadataLineage(assetId, packId);
  if (!lineage) {
    return Response.json({ error: "Asset not found" }, { status: 404 });
  }

  const body = metadataLineageResponseSchema.parse({
    data: {
      assetId,
      upstream: lineage.upstream,
      downstream: lineage.downstream,
      nodes: lineage.nodes,
      edges: lineage.edges,
      ...(lineage.dependencyOrder
        ? { dependencyOrder: lineage.dependencyOrder }
        : {}),
      ...(lineage.cycleError ? { cycleError: lineage.cycleError } : {}),
    },
  });
  return Response.json(body);
}
