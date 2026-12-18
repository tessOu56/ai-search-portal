import type { LoaderFunctionArgs } from "react-router";

import { listAuditEventsAsync } from "~/services/audit-log.server";
import {
  rejectIfRateLimited,
  requirePrincipal,
} from "~/services/route-guard.server";
import { listAuditEventsResponseSchema } from "~/shared/contracts";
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
  const limited = rejectIfRateLimited(request, "audit");
  if (limited) return limited;

  const auth = requirePrincipal(request, ["admin"]);
  if ("response" in auth) return auth.response;

  const url = new URL(request.url);
  const rawLimit = Number.parseInt(url.searchParams.get("limit") ?? "50", 10);
  const limit = Number.isNaN(rawLimit)
    ? 50
    : Math.min(500, Math.max(0, rawLimit));
  const format = url.searchParams.get("format")?.trim().toLowerCase();
  const requestId = resolveHttpRequestId(request);
  logApiCorrelation({ type: "api.audit.list", requestId, route: "/api/audit" });

  const body = listAuditEventsResponseSchema.parse(
    await listAuditEventsAsync(limit, context)
  );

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
    return new Response(auditEventsToExportJson(body.data, body.total), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${governanceExportFilename("audit", "json")}"`,
        "Cache-Control": "no-store",
      },
    });
  }

  return jsonApiResponse(request, body);
}
