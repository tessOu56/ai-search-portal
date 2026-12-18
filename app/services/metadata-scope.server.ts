import type { ClassificationTier } from "~/shared/governance/query-scope";

import { allowedClassificationsForRequest } from "./query-scope.server";

/** True when the asset classification is visible under the caller's auth scope. */
export function metadataAssetVisibleToRequest(
  request: Request,
  classification: ClassificationTier
): boolean {
  return allowedClassificationsForRequest(request).includes(classification);
}
