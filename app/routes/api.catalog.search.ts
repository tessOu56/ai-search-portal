import type { LoaderFunctionArgs } from "react-router";

import {
  isCatalogSearchFixEnabled,
  logCatalogSearchCorrelation,
  readCatalogSearchBffDeadlineMs,
  runCatalogSearchBff,
} from "~/middleware/catalog-search-bff.server";
import { rejectIfRateLimited } from "~/services/route-guard.server";
import {
  CHAT_REQUEST_ID_HEADER,
  jsonApiResponse,
  jsonStructuredErrorResponse,
  resolveHttpRequestId,
} from "~/shared/observability/request-id.server";

/** GET /api/catalog/search — traced BFF over upstream catalog search adapter. */
export async function loader({ request }: LoaderFunctionArgs) {
  const limited = rejectIfRateLimited(request, "knowledge");
  if (limited) return limited;

  const url = new URL(request.url);
  const query = url.searchParams.get("q")?.trim() ?? "";
  if (query.length === 0) {
    return jsonStructuredErrorResponse(request, {
      error: "Query required",
      code: "INVALID_QUERY",
      status: 400,
    });
  }

  const requestId = resolveHttpRequestId(request);
  const mode = isCatalogSearchFixEnabled() ? "fixed" : "legacy";

  try {
    const body = await runCatalogSearchBff({
      query,
      requestIdHeader: request.headers.get(CHAT_REQUEST_ID_HEADER),
      requestIdQuery: url.searchParams.get("requestId"),
      mode,
      bffDeadlineMs: readCatalogSearchBffDeadlineMs(),
    });
    return jsonApiResponse(request, body, { status: 200 });
  } catch {
    logCatalogSearchCorrelation({
      type: "catalog.search.error",
      requestId,
      outcome: "error",
    });
    return jsonStructuredErrorResponse(request, {
      error: "Catalog search failed",
      code: "CATALOG_SEARCH_FAILED",
      status: 500,
    });
  }
}
