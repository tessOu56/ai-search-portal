import type { Principal } from "@ai-search-portal/contracts";

import {
  accessRequestListQueryFromSearchParams,
  auditListQueryFromSearchParams,
  governanceListUsesCursorMode,
  listAccessApplicationsResponseSchema,
  listAuditEventsResponseSchema,
} from "~/shared/contracts";
import {
  InvalidGovernanceCursorError,
  isGovernanceListLimitInvalid,
  paginateAccessApplications,
  paginateAuditEvents,
} from "~/shared/governance/governance-cursor-list.server";
import { jsonStructuredErrorResponse } from "~/shared/observability/request-id.server";

import { listAccessApplicationsAsync } from "./access-request-store.server";
import {
  listAllAuditEventsAsync,
  listAuditEventsAsync,
} from "./audit-log.server";
import { listVisibleRequesterId } from "./auth.server";

export async function queryAuditEventsForHttp(
  request: Request,
  context?: unknown
): Promise<
  | { ok: true; body: ReturnType<typeof listAuditEventsResponseSchema.parse> }
  | { ok: false; response: Response }
> {
  const url = new URL(request.url);
  const cursorMode = governanceListUsesCursorMode(url.searchParams);
  if (cursorMode) {
    if (isGovernanceListLimitInvalid(url.searchParams.get("limit"))) {
      return {
        ok: false,
        response: jsonStructuredErrorResponse(request, {
          error: "limit must be an integer between 1 and 100",
          code: "INVALID_LIMIT",
          status: 400,
        }),
      };
    }
    const parsed = auditListQueryFromSearchParams(url.searchParams);
    if (!parsed.success) {
      return {
        ok: false,
        response: jsonStructuredErrorResponse(request, {
          error: "Invalid audit list query",
          code: "INVALID_QUERY",
          status: 400,
        }),
      };
    }
    try {
      const inventory = await listAllAuditEventsAsync(context);
      const paged = paginateAuditEvents({
        events: inventory.events,
        facets: parsed.data,
        limit: parsed.data.limit,
        cursor: parsed.data.cursor,
      });
      return {
        ok: true,
        body: listAuditEventsResponseSchema.parse({
          data: paged.data,
          total: inventory.total,
          meta: paged.meta,
        }),
      };
    } catch (error) {
      if (error instanceof InvalidGovernanceCursorError) {
        return {
          ok: false,
          response: jsonStructuredErrorResponse(request, {
            error: error.message,
            code: "INVALID_CURSOR",
            status: 400,
          }),
        };
      }
      throw error;
    }
  }

  const limitParam = url.searchParams.get("limit");
  const rawLimit = limitParam === null ? 50 : Number.parseInt(limitParam, 10);
  if (Number.isNaN(rawLimit) || rawLimit < 1) {
    return {
      ok: false,
      response: jsonStructuredErrorResponse(request, {
        error: "limit must be an integer between 1 and 500",
        code: "INVALID_LIMIT",
        status: 400,
      }),
    };
  }
  const limit = Math.min(500, rawLimit);
  return {
    ok: true,
    body: listAuditEventsResponseSchema.parse(
      await listAuditEventsAsync(limit, context)
    ),
  };
}

export async function queryAccessApplicationsForHttp(
  request: Request,
  user: Principal,
  context?: unknown
): Promise<
  | {
      ok: true;
      body: ReturnType<typeof listAccessApplicationsResponseSchema.parse>;
    }
  | { ok: false; response: Response }
> {
  const url = new URL(request.url);
  const requesterId = listVisibleRequesterId(user);
  const cursorMode = governanceListUsesCursorMode(url.searchParams);

  if (cursorMode) {
    if (isGovernanceListLimitInvalid(url.searchParams.get("limit"))) {
      return {
        ok: false,
        response: jsonStructuredErrorResponse(request, {
          error: "limit must be an integer between 1 and 100",
          code: "INVALID_LIMIT",
          status: 400,
        }),
      };
    }
    const parsed = accessRequestListQueryFromSearchParams(url.searchParams);
    if (!parsed.success) {
      return {
        ok: false,
        response: jsonStructuredErrorResponse(request, {
          error: "Invalid access request list query",
          code: "INVALID_QUERY",
          status: 400,
        }),
      };
    }
    try {
      const rows = await listAccessApplicationsAsync({ requesterId }, context);
      const paged = paginateAccessApplications({
        rows,
        facets: parsed.data,
        limit: parsed.data.limit,
        cursor: parsed.data.cursor,
      });
      return {
        ok: true,
        body: listAccessApplicationsResponseSchema.parse({
          data: paged.data,
          meta: paged.meta,
        }),
      };
    } catch (error) {
      if (error instanceof InvalidGovernanceCursorError) {
        return {
          ok: false,
          response: jsonStructuredErrorResponse(request, {
            error: error.message,
            code: "INVALID_CURSOR",
            status: 400,
          }),
        };
      }
      throw error;
    }
  }

  const pendingOnly = url.searchParams.get("pendingOnly") === "1";
  const rows = await listAccessApplicationsAsync(
    { requesterId, pendingOnly },
    context
  );
  return {
    ok: true,
    body: listAccessApplicationsResponseSchema.parse({ data: rows }),
  };
}
