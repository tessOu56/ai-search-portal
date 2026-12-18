import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";

import {
  submitMetadataAccessRequest,
  submitMetadataAccessRequestAsync,
} from "~/services/access-policy.server";
import {
  listAccessApplicationsAsync,
  rememberIdempotencyKey,
  resolveIdempotencyKey,
} from "~/services/access-request-store.server";
import { listVisibleRequesterId } from "~/services/auth.server";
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
  listAccessApplicationsResponseSchema,
  metadataAccessRequestSchema,
  submitAccessResponseSchema,
} from "~/shared/contracts";
import {
  accessApplicationsToCsv,
  accessApplicationsToExportJson,
  governanceExportFilename,
} from "~/shared/governance/governance-export";

export async function loader({ request, context }: LoaderFunctionArgs) {
  const limited = rejectIfRateLimited(request, "governanceWrite");
  if (limited) return limited;

  const auth = requirePrincipal(request);
  if ("response" in auth) return auth.response;

  const url = new URL(request.url);
  const pendingOnly = url.searchParams.get("pendingOnly") === "1";
  const requesterId = listVisibleRequesterId(auth.user);
  const rows = await listAccessApplicationsAsync(
    {
      requesterId,
      pendingOnly,
    },
    context
  );
  const body = listAccessApplicationsResponseSchema.parse({ data: rows });
  const format = url.searchParams.get("format")?.trim().toLowerCase();
  if (format === "csv") {
    const restricted =
      auth.user.authRole === "requester"
        ? rows.every((row) => row.requesterId === auth.user.id)
        : true;
    if (!restricted) {
      return Response.json(
        { error: "Export scope violation" },
        { status: 403 }
      );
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
        ? rows.every((row) => row.requesterId === auth.user.id)
        : true;
    if (!restricted) {
      return Response.json(
        { error: "Export scope violation" },
        { status: 403 }
      );
    }
    return new Response(accessApplicationsToExportJson(body.data), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${governanceExportFilename("access", "json")}"`,
        "Cache-Control": "no-store",
      },
    });
  }
  return Response.json(body);
}

function submitFailureResponse(
  result: Extract<ReturnType<typeof submitMetadataAccessRequest>, { ok: false }>
) {
  if (result.status === 422) {
    return Response.json(governanceHitlError(result.error, result.decision), {
      status: 422,
    });
  }
  if (result.status === 403) {
    return Response.json(governanceDeniedError(result.error, result.decision), {
      status: 403,
    });
  }
  return Response.json(
    { error: result.error, decision: result.decision },
    { status: result.status }
  );
}

export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  const limited = rejectIfRateLimited(request, "governanceWrite");
  if (limited) return limited;

  const auth = requirePrincipal(request);
  if ("response" in auth) return auth.response;

  const idempotencyKey = request.headers.get("Idempotency-Key")?.trim();
  if (idempotencyKey) {
    const existing = resolveIdempotencyKey(idempotencyKey);
    if (existing?.decision) {
      const body = submitAccessResponseSchema.parse({
        data: {
          requestId: existing.id,
          status: existing.status,
          decision: existing.decision,
          auditLogged: existing.decision.require_audit,
        },
      });
      return Response.json(body, {
        status: existing.status === "draft" ? 201 : 202,
      });
    }
  }

  const raw = await readJsonBody(request);
  if (!raw.ok) return jsonBodyErrorResponse(raw);

  const parsed = metadataAccessRequestSchema.safeParse(raw.value);
  if (!parsed.success) {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  const result = await submitMetadataAccessRequestAsync(
    {
      ...parsed.data,
      role: auth.user.opaRole,
      requesterId: auth.user.id,
    },
    context
  );
  if (!result.ok) return submitFailureResponse(result);

  if (idempotencyKey) {
    rememberIdempotencyKey(idempotencyKey, result.data.requestId);
  }

  const body = submitAccessResponseSchema.parse({ data: result.data });
  return Response.json(body, { status: result.status });
}
