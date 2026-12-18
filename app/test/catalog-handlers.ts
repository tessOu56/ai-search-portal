/**
 * MSW handlers for /api/catalog/search — cross-layer trace BFF.
 */

import { catalogSearchBffResponseSchema } from "@ai-search-portal/contracts";
import { http, HttpResponse } from "msw";

import { runCatalogSearchBff } from "~/middleware/catalog-search-bff.server";

export const catalogSearchHandlers = [
  http.get("/api/catalog/search", async ({ request }) => {
    const url = new URL(request.url);
    const q = url.searchParams.get("q")?.trim() ?? "";
    if (!q) {
      return HttpResponse.json({ error: "Query required" }, { status: 400 });
    }
    const body = await runCatalogSearchBff({
      query: q,
      requestIdHeader: request.headers.get("x-request-id"),
      requestIdQuery: url.searchParams.get("requestId"),
      mode: "fixed",
      bffDeadlineMs: 3000,
    });
    return HttpResponse.json(catalogSearchBffResponseSchema.parse(body));
  }),
];
