import type { LoaderFunctionArgs } from "react-router";
import { describe, expect, it } from "vitest";

import { loader } from "~/routes/api.chat";
import { authHeaders, TEST_REQUESTER_TOKEN } from "~/test/auth-fixtures";

async function call(url: string, headers?: HeadersInit) {
  return loader({
    request: new Request(url, { headers }),
    params: {},
    context: {},
  } as LoaderFunctionArgs);
}

describe("api.chat loader — query contract", () => {
  it("returns 401 when unauthenticated", async () => {
    const response = await call("http://localhost/api/chat?q=orders");
    expect(response.status).toBe(401);
  });

  it("returns 400 when q is missing", async () => {
    const response = await call(
      "http://localhost/api/chat",
      authHeaders(TEST_REQUESTER_TOKEN)
    );
    expect(response.status).toBe(400);
  });

  it("returns 400 when q is blank", async () => {
    const response = await call(
      "http://localhost/api/chat?q=%20%20",
      authHeaders(TEST_REQUESTER_TOKEN)
    );
    expect(response.status).toBe(400);
  });

  it("accepts valid q and returns an SSE response", async () => {
    const response = await call(
      "http://localhost/api/chat?q=orders",
      authHeaders(TEST_REQUESTER_TOKEN)
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("text/event-stream");
  });

  it("answers in the page locale even when the browser prefers English", async () => {
    const response = await call(
      "http://localhost/api/chat?q=%E6%98%A8%E5%A4%A9%E6%9C%89%E5%B9%BE%E7%AD%86%E8%A8%82%E5%96%AE%EF%BC%9F&locale=zh-TW&pack=metalcraft-studio",
      {
        ...authHeaders(TEST_REQUESTER_TOKEN),
        "Accept-Language": "en-US,en;q=0.9",
      }
    );
    expect(response.status).toBe(200);
    const body = await response.text();
    expect(body).toContain("每日訂單摘要");
    expect(body).not.toContain("does not query live");
    expect(body).not.toContain("fact_orders");
  });

  it("echoes client requestId on the SSE response", async () => {
    const requestId = "00000000-0000-4000-8000-0000000000aa";
    const response = await call(
      `http://localhost/api/chat?q=orders&requestId=${requestId}`,
      authHeaders(TEST_REQUESTER_TOKEN)
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("x-request-id")).toBe(requestId);
  });
});
