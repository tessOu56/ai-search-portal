import { expect, test } from "@playwright/test";

const CORRELATION = "00000000-0000-4000-8000-0000000000e2";

test.describe("API request tracing", () => {
  test("GET /api/health echoes X-Request-Id and exposes diagnostics", async ({
    request,
  }) => {
    const response = await request.get("/api/health", {
      headers: { "x-request-id": CORRELATION },
    });
    expect(response.ok()).toBeTruthy();
    const healthHeaders = response.headers();
    expect(healthHeaders["x-request-id"]).toBe(CORRELATION);
    expect(healthHeaders["cache-control"]).toContain("no-store");
    const json = (await response.json()) as {
      data: {
        status: string;
        requestId: string;
        runtime: { agentMode: string };
      };
    };
    expect(json.data.status).toBe("ok");
    expect(json.data.requestId).toBe(CORRELATION);
    expect(json.data.runtime.agentMode).toMatch(/live_llm|offline_fixture/);
  });

  test("GET /api/audit without auth returns structured error + header", async ({
    request,
  }) => {
    const response = await request.get("/api/audit", {
      headers: { "x-request-id": CORRELATION },
    });
    expect(response.status()).toBe(401);
    const auditHeaders = response.headers();
    expect(auditHeaders["x-request-id"]).toBe(CORRELATION);
    const body = (await response.json()) as {
      error: string;
      code: string;
      requestId: string;
      timestamp: string;
    };
    expect(body.code).toBe("UNAUTHENTICATED");
    expect(body.requestId).toBe(CORRELATION);
    expect(body.timestamp).toBeTruthy();
  });
});
