import type { LoaderFunctionArgs } from "react-router";

import { queryAuditEventsForHttp } from "~/services/governance-list.server";
import { runWithPreviewGovernance } from "~/services/preview-governance-journal.server";
import {
  rejectIfRateLimited,
  requirePrincipal,
} from "~/services/route-guard.server";
import {
  auditEventsToCsv,
  auditEventsToExportJson,
  governanceExportFilename,
} from "~/shared/governance/governance-export";
import {
  jsonApiResponse,
  logApiCorrelation,
  resolveHttpRequestId,
} from "~/shared/observability/request-id.server";

/** GET /api/audit?limit=50&format=json|csv — admin-only audit query / export. */
export async function loader({ request, context }: LoaderFunctionArgs) {
  return runWithPreviewGovernance(request, context, () =>
    loadAuditApi(request, context)
  );
}

async function loadAuditApi(request: Request, context: unknown) {
  const limited = rejectIfRateLimited(request, "audit");
  if (limited) return limited;

  const auth = requirePrincipal(request, ["admin"]);
  if ("response" in auth) return auth.response;

  const url = new URL(request.url);
  const format = url.searchParams.get("format")?.trim().toLowerCase();
  const requestId = resolveHttpRequestId(request);
  logApiCorrelation({ type: "api.audit.list", requestId, route: "/api/audit" });

  const result = await queryAuditEventsForHttp(request, context);
  if (!result.ok) return result.response;

  const body = result.body;

  if (format === "csv") {
    return new Response(auditEventsToCsv(body.data), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${governanceExportFilename("audit", "csv")}"`,
        "Cache-Control": "no-store",
      },
    });
  }
  if (format === "json") {
    return new Response(
      auditEventsToExportJson(body.data, body.total, body.meta),
      {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="${governanceExportFilename("audit", "json")}"`,
          "Cache-Control": "no-store",
        },
      }
    );
  }

  return jsonApiResponse(request, body);
}
