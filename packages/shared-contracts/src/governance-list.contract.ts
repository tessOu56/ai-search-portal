/**
 * Wave-3: opaque cursor pagination + multi-facet filters for governance list APIs.
 */

import { z } from "zod";

import {
  accessApplicationSchema,
  accessRequestLifecycleStatusSchema,
} from "./access-request.contract.js";
import {
  auditActionSchema,
  auditEventSchema,
  auditOutcomeSchema,
} from "./audit.contract.js";

/** Cursor list page size (server-enforced). */
export const GOVERNANCE_LIST_LIMIT_MIN = 1;
export const GOVERNANCE_LIST_LIMIT_MAX = 100;

export const governanceListLimitSchema = z.coerce
  .number()
  .int()
  .min(GOVERNANCE_LIST_LIMIT_MIN)
  .max(GOVERNANCE_LIST_LIMIT_MAX);

export const governanceOpaqueCursorSchema = z
  .string()
  .min(1)
  .max(512)
  .regex(/^[A-Za-z0-9_-]+$/, "expect base64url cursor");

const isoDateParam = z
  .string()
  .min(1)
  .refine((value) => !Number.isNaN(Date.parse(value)), {
    message: "expect ISO 8601 date",
  });

export const governanceDateWindowQuerySchema = z.object({
  from: isoDateParam.optional(),
  to: isoDateParam.optional(),
});

export const auditListFacetQuerySchema = governanceDateWindowQuerySchema.extend(
  {
    action: auditActionSchema.optional(),
    /** Maps to audit `outcome` field. */
    status: auditOutcomeSchema.optional(),
    /** Substring match on actor id or role. */
    actor: z.string().min(1).max(128).optional(),
    /** Free-text match across action, resource id, reasons. */
    q: z.string().min(1).max(200).optional(),
  }
);

export type AuditListFacetQuery = z.infer<typeof auditListFacetQuerySchema>;

export const accessRequestListFacetQuerySchema =
  governanceDateWindowQuerySchema.extend({
    status: accessRequestLifecycleStatusSchema.optional(),
    /** Substring match on requester id. */
    actor: z.string().min(1).max(128).optional(),
    /** Substring match on asset id, asset name, application id. */
    q: z.string().min(1).max(200).optional(),
    pendingOnly: z
      .union([z.literal("1"), z.literal("true")])
      .optional()
      .transform((v) => v === "1" || v === "true"),
  });

export type AccessRequestListFacetQuery = z.infer<
  typeof accessRequestListFacetQuerySchema
>;

export const governanceListQuerySchema = z.object({
  limit: governanceListLimitSchema.optional(),
  cursor: governanceOpaqueCursorSchema.optional(),
});

export const governanceAppliedFiltersSchema = z.record(
  z.string(),
  z.union([z.string(), z.boolean(), z.number()])
);

export type GovernanceAppliedFilters = z.infer<
  typeof governanceAppliedFiltersSchema
>;

export const governanceListMetaSchema = z.object({
  nextCursor: governanceOpaqueCursorSchema.optional(),
  prevCursor: governanceOpaqueCursorSchema.optional(),
  hasMore: z.boolean(),
  totalMatched: z.number().int().nonnegative(),
  appliedFilters: governanceAppliedFiltersSchema,
});

export type GovernanceListMeta = z.infer<typeof governanceListMetaSchema>;

export const governanceListQueryErrorCodeSchema = z.enum([
  "INVALID_CURSOR",
  "INVALID_LIMIT",
  "INVALID_QUERY",
]);

export type GovernanceAuditListQuery = AuditListFacetQuery & {
  limit?: number;
  cursor?: string;
};

export type GovernanceAccessListQuery = AccessRequestListFacetQuery & {
  limit?: number;
  cursor?: string;
};

export function auditListQueryFromSearchParams(
  params: URLSearchParams
):
  | { success: true; data: GovernanceAuditListQuery }
  | { success: false; error: z.ZodError } {
  const raw = {
    limit: params.has("limit") ? params.get("limit") : undefined,
    cursor: params.get("cursor") ?? undefined,
    action: params.get("action") ?? undefined,
    status: params.get("status") ?? undefined,
    actor: params.get("actor") ?? undefined,
    q: params.get("q") ?? undefined,
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
  };
  const facets = auditListFacetQuerySchema.safeParse(raw);
  if (!facets.success) return { success: false, error: facets.error };
  const paging = governanceListQuerySchema.safeParse(raw);
  if (!paging.success) {
    return { success: false, error: paging.error };
  }
  return {
    success: true,
    data: { ...facets.data, ...paging.data },
  };
}

export function accessRequestListQueryFromSearchParams(
  params: URLSearchParams
):
  | { success: true; data: GovernanceAccessListQuery }
  | { success: false; error: z.ZodError } {
  const raw = {
    limit: params.has("limit") ? params.get("limit") : undefined,
    cursor: params.get("cursor") ?? undefined,
    status: params.get("status") ?? undefined,
    actor: params.get("actor") ?? undefined,
    q: params.get("q") ?? undefined,
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
    pendingOnly: params.get("pendingOnly") ?? undefined,
  };
  const facets = accessRequestListFacetQuerySchema.safeParse(raw);
  if (!facets.success) return { success: false, error: facets.error };
  const paging = governanceListQuerySchema.safeParse(raw);
  if (!paging.success) {
    return { success: false, error: paging.error };
  }
  return {
    success: true,
    data: { ...facets.data, ...paging.data },
  };
}

export const listAuditEventsResponseSchema = z.object({
  data: z.array(auditEventSchema),
  total: z.number().int().nonnegative(),
  meta: governanceListMetaSchema.optional(),
});

export const listAccessApplicationsResponseSchema = z.object({
  data: z.array(accessApplicationSchema),
  meta: governanceListMetaSchema.optional(),
});

export function governanceListUsesCursorMode(params: URLSearchParams): boolean {
  if (params.get("listMode") === "cursor") return true;
  if (params.has("cursor")) return true;
  const facetKeys = ["action", "status", "actor", "q", "from", "to"] as const;
  return facetKeys.some((key) => {
    const value = params.get(key);
    return value !== null && value.trim() !== "";
  });
}
