import type { ClassificationTier } from "~/shared/governance/query-scope";

import { authenticateRequest } from "./auth.server";

const SIGNED_IN_TIERS: ClassificationTier[] = [
  "public",
  "internal",
  "PII",
  "confidential",
];

const ANONYMOUS_TIERS: ClassificationTier[] = ["public"];

export function allowedClassificationsForRequest(
  request: Request
): ClassificationTier[] {
  const auth = authenticateRequest(request);
  return auth.ok ? SIGNED_IN_TIERS : ANONYMOUS_TIERS;
}

export function isAnonymousRequest(request: Request): boolean {
  return !authenticateRequest(request).ok;
}
