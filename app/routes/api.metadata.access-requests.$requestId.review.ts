import type { ActionFunctionArgs } from "react-router";

import {
  editAccessApplicationAsync,
  getAccessApplicationAsync,
  reviewAccessApplicationAsync,
} from "~/services/access-request-store.server";
import { appendAuditEventAsync } from "~/services/audit-log.server";
import {
  assertCanApproveApplication,
  authFailureResponse,
} from "~/services/auth.server";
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
  governanceInvalidTransitionError,
  governancePolicyErrorSchema,
  reviewAccessRequestSchema,
  reviewAccessResponseSchema,
  toolExecutionErrorSchema,
} from "~/shared/contracts";
import { resolveHttpRequestId } from "~/shared/observability/request-id.server";

function reviewOutcome(decision: "edited" | "approved" | "denied") {
  if (decision === "edited") return "edited" as const;
  if (decision === "approved") return "approved" as const;
  return "denied" as const;
}

function reviewAuditAction(decision: "edited" | "approved" | "denied") {
  if (decision === "edited") return "access_request.edit" as const;
  if (decision === "approved") return "access_request.approve" as const;
  return "access_request.deny" as const;
}

export async function action({ request, params, context }: ActionFunctionArgs) {
  return runWithPreviewGovernance(request, context, () =>
    reviewAccessRequestApi(request, params.requestId, context)
  );
}

async function reviewAccessRequestApi(
  request: Request,
  requestId: string | undefined,
  context: unknown
) {
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  const limited = rejectIfRateLimited(request, "governanceWrite");
  if (limited) return limited;

  const auth = requirePrincipal(request);
  if ("response" in auth) return auth.response;

  if (!requestId) {
    return Response.json({ error: "Missing requestId" }, { status: 400 });
  }

  const raw = await readJsonBody(request);
  if (!raw.ok) return jsonBodyErrorResponse(raw, request);

  const parsed = reviewAccessRequestSchema.safeParse(raw.value);
  if (!parsed.success) {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  const current = await getAccessApplicationAsync(requestId, context);
  if (!current) {
    return Response.json(
      governancePolicyErrorSchema.parse({
        error: "Access request not found",
        code: "NOT_FOUND",
      }),
      { status: 404 }
    );
  }

  const reviewGate = assertCanApproveApplication(auth.user, current);
  if (!reviewGate.ok) return authFailureResponse(reviewGate, request);

  const updated =
    parsed.data.decision === "edited"
      ? await editAccessApplicationAsync(
          {
            id: requestId,
            purpose: parsed.data.purpose,
            role: parsed.data.role,
          },
          context
        )
      : await reviewAccessApplicationAsync(
          {
            id: requestId,
            decision: parsed.data.decision,
          },
          context
        );

  if (!updated.ok) {
    if (updated.reason === "not_found") {
      return Response.json(
        governancePolicyErrorSchema.parse({
          error: "Access request not found",
          code: "NOT_FOUND",
        }),
        { status: 404 }
      );
    }
    return Response.json(
      governanceInvalidTransitionError(
        `Cannot ${parsed.data.decision} when status is ${current.status}`
      ),
      { status: 409 }
    );
  }

  const decisionId =
    updated.data.decision?.decision_id ?? `review:${requestId}`;
  const outcome = reviewOutcome(parsed.data.decision);

  const correlationId = resolveHttpRequestId(request);
  await appendAuditEventAsync(
    {
      action: reviewAuditAction(parsed.data.decision),
      actor: { role: auth.user.opaRole, id: auth.user.id },
      resource: { type: "metadata_asset", id: updated.data.assetId },
      decisionId,
      requestId: updated.data.id,
      outcome,
      requireAudit: true,
      reasons: [
        `review:${parsed.data.decision}`,
        `http_correlation:${correlationId}`,
      ],
    },
    context
  );

  const body = reviewAccessResponseSchema.parse({ data: updated.data });
  return Response.json(body);
}

/** Stable HITL error shape helper for callers. */
export function hitlRequiredBody(tool = "access_request.submit") {
  return toolExecutionErrorSchema.parse({
    code: "HITL_REQUIRED",
    message: "Human confirmation required before executing this tool",
    tool,
    riskLevel: "high",
  });
}
