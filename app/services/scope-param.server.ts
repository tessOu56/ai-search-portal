import type { ClassificationTier } from "~/shared/governance/query-scope";

import {
  allowedClassificationsForRequest,
  isAnonymousRequest,
} from "./query-scope.server";

/** URL `scope=public` forces public-tier catalog visibility (embed / deep links). */
export function resolveScopeClassificationsFromRequest(
  request: Request
): ClassificationTier[] {
  const url = new URL(request.url);
  const scope = url.searchParams.get("scope")?.trim().toLowerCase();
  if (scope === "public") {
    return ["public"];
  }
  return allowedClassificationsForRequest(request);
}

export function isEmbedFriendlyRequest(request: Request): boolean {
  const url = new URL(request.url);
  return (
    url.pathname === "/embed/search" ||
    url.searchParams.get("embed") === "1" ||
    isAnonymousRequest(request)
  );
}
