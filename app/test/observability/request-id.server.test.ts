import { CHAT_REQUEST_ID_HEADER } from "@ai-search-portal/contracts";
import { describe, expect, it } from "vitest";

import {
  jsonStructuredErrorResponse,
  resolveHttpRequestId,
} from "~/shared/observability/request-id.server";

const VALID = "00000000-0000-4000-8000-000000000099";

describe("resolveHttpRequestId", () => {
  it("accepts a valid incoming X-Request-Id", () => {
    const request = new Request("http://localhost/api/items", {
      headers: { [CHAT_REQUEST_ID_HEADER]: VALID },
    });
    expect(resolveHttpRequestId(request)).toBe(VALID);
  });
});

describe("jsonStructuredErrorResponse", () => {
  it("returns structured JSON and echoes X-Request-Id", async () => {
    const request = new Request("http://localhost/api/audit", {
      headers: { [CHAT_REQUEST_ID_HEADER]: VALID },
    });
    const response = jsonStructuredErrorResponse(request, {
      error: "Forbidden",
      code: "FORBIDDEN",
      status: 403,
    });
    expect(response.status).toBe(403);
    expect(response.headers.get(CHAT_REQUEST_ID_HEADER)).toBe(VALID);
    const json = (await response.json()) as {
      error: string;
      code: string;
      requestId: string;
      timestamp: string;
    };
    expect(json).toMatchObject({
      error: "Forbidden",
      code: "FORBIDDEN",
      requestId: VALID,
    });
    expect(json.timestamp.length).toBeGreaterThan(10);
  });
});
