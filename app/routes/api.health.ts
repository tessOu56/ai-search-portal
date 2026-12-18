import { healthResponseSchema } from "@ai-search-portal/contracts";
import type { LoaderFunctionArgs } from "react-router";

import {
  jsonApiResponse,
  resolveHttpRequestId,
} from "~/shared/observability/request-id.server";
import { buildRuntimeHealthPayload } from "~/shared/observability/runtime-diagnostics.server";

/** GET /api/health — non-sensitive runtime plane diagnostics for support engineers. */
export function loader({ request, context }: LoaderFunctionArgs) {
  const requestId = resolveHttpRequestId(request);
  const body = healthResponseSchema.parse({
    data: buildRuntimeHealthPayload(requestId, context),
  });
  return jsonApiResponse(request, body, { status: 200 });
}
