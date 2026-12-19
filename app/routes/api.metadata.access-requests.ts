import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";

import {
  submitMetadataAccessRequest,
  submitMetadataAccessRequestAsync,
} from "~/services/access-policy.server";
import {
  rememberIdempotencyKeyAsync,
  resolveIdempotencyKeyAsync,
} from "~/services/access-request-store.server";
import { queryAccessApplicationsForHttp } from "~/services/governance-list.server";
import { runWithPreviewGovernance } from "~/services/preview-governance-journal.server";
import {
  jsonBodyErrorResponse,
  readJsonBody,
} from "~/services/request-body.server";
import {
  rejectIfRateLimited,
  requirePrincipal,
} from "~/services/route-guard.server";
import {
  governanceDeniedError,
  governanceHitlError,
  metadataAccessRequestSchema,
  submitAccessResponseSchema,
} from "~/shared/contracts";
import {
  accessApplicationsToCsv,
  accessApplicationsToExportJson,
  governanceExportFilename,
} from "~/shared/governance/governance-export";
import {
  jsonApiResponse,
  jsonStructuredErrorResponse,
  logApiCorrelation,
  resolveHttpRequestId,
} from "~/shared/observability/request-id.server";

export async function loader({ request, context }: LoaderFunctionArgs) {
  return runWithPreviewGovernance(request, context, () =>
    listAccessRequestsApi(request, context)
  );
}

async function listAccessRequestsApi(request: Request, context: unknown) {
  const limited = rejectIfRateLimited(request, "governanceWrite");
  if (limited) return limited;

  const auth = requirePrincipal(request);
  if ("response" in auth) return auth.response;

  const url = new URL(request.url);
  const format = url.searchParams.get("format")?.trim().toLowerCase();
  const result = await queryAccessApplicationsForHttp(
    request,
    auth.user,
    context
  );
  if (!result.ok) return result.response;
  const body = result.body;
  if (format === "csv") {
    const restricted =
      auth.user.authRole === "requester"
        ? body.data.every((row) => row.requesterId === auth.user.id)
        : true;
    if (!restricted) {
      return jsonStructuredErrorResponse(request, {
        error: "Export scope violation",
        code: "FORBIDDEN",
        status: 403,
      });
    }
    return new Response(accessApplicationsToCsv(body.data), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${governanceExportFilename("access", "csv")}"`,
        "Cache-Control": "no-store",
      },
    });
  }
  if (format === "json") {
    const restricted =
      auth.user.authRole === "requester"
        ? body.data.every((row) => row.requesterId === auth.user.id)
        : true;
    if (!restricted) {
      return jsonStructuredErrorResponse(request, {
        error: "Export scope violation",
        code: "FORBIDDEN",
        status: 403,
      });
    }
    return new Response(accessApplicationsToExportJson(body.data), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${governanceExportFilename("access", "json")}"`,
        "Cache-Control": "no-store",
      },
    });
  }
  return jsonApiResponse(request, body);
}

function submitFailureResponse(
  request: Request,
  result: Extract<ReturnType<typeof submitMetadataAccessRequest>, { ok: false }>
) {
  if (result.status === 422) {
    return jsonApiResponse(
      request,
      governanceHitlError(result.error, result.decision),
      {
        status: 422,
      }
    );
  }
  if (result.status === 403) {
    return jsonApiResponse(
      request,
      governanceDeniedError(result.error, result.decision),
      {
        status: 403,
      }
    );
  }
  return jsonStructuredErrorResponse(request, {
    error: result.error,
    code: "ACCESS_REQUEST_REJECTED",
    status: result.status,
    extra: { decision: result.decision },
  });
}

export async function action({ request, context }: ActionFunctionArgs) {
  return runWithPreviewGovernance(request, context, () =>
    submitAccessRequestApi(request, context)
  );
}

async function submitAccessRequestApi(request: Request, context: unknown) {
  if (request.method !== "POST") {
    return jsonStructuredErrorResponse(request, {
      error: "Method not allowed",
      code: "METHOD_NOT_ALLOWED",
      status: 405,
    });
  }

  const limited = rejectIfRateLimited(request, "governanceWrite");
  if (limited) return limited;

  const auth = requirePrincipal(request);
  if ("response" in auth) return auth.response;

  const idempotencyKey = request.headers.get("Idempotency-Key")?.trim();
  if (idempotencyKey) {
    const existing = await resolveIdempotencyKeyAsync(idempotencyKey, context);
    if (existing?.decision) {
      const body = submitAccessResponseSchema.parse({
        data: {
          requestId: existing.id,
          status: existing.status,
          decision: existing.decision,
          auditLogged: existing.decision.require_audit,
        },
      });
      return jsonApiResponse(request, body, {
        status: existing.status === "draft" ? 201 : 202,
      });
    }
  }

  const raw = await readJsonBody(request);
  if (!raw.ok) return jsonBodyErrorResponse(raw, request);

  const parsed = metadataAccessRequestSchema.safeParse(raw.value);
  if (!parsed.success) {
    return jsonStructuredErrorResponse(request, {
      error: "Invalid request body",
      code: "INVALID_BODY",
      status: 400,
    });
  }

  const result = await submitMetadataAccessRequestAsync(
    {
      ...parsed.data,
      role: auth.user.opaRole,
      requesterId: auth.user.id,
    },
    context
  );
  if (!result.ok) return submitFailureResponse(request, result);

  if (idempotencyKey) {
    await rememberIdempotencyKeyAsync(
      idempotencyKey,
      result.data.requestId,
      context
    );
  }

  const requestId = resolveHttpRequestId(request);
  logApiCorrelation({
    type: "api.access_request.submit",
    requestId,
    route: "/api/metadata/access-requests",
    outcome: result.data.status,
  });

  const body = submitAccessResponseSchema.parse({ data: result.data });
  return jsonApiResponse(request, body, { status: result.status });
}
