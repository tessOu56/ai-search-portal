import { CHAT_REQUEST_ID_HEADER } from "@ai-search-portal/contracts";
import type { LoaderFunctionArgs } from "react-router";
import { describe, expect, it } from "vitest";

import { loader } from "~/routes/api.health";
import { API_HEALTH } from "~/shared/api/paths";
import { healthResponseSchema } from "~/shared/contracts";

const VALID = "00000000-0000-4000-8000-000000000088";

function loaderArgs(headers?: HeadersInit): LoaderFunctionArgs {
  return {
    request: new Request(`http://localhost${API_HEALTH}`, { headers }),
    params: {},
    context: {},
  } as LoaderFunctionArgs;
}

describe("GET /api/health", () => {
  it("returns runtime diagnostics without secrets", async () => {
    const response = loader(loaderArgs({ [CHAT_REQUEST_ID_HEADER]: VALID }));
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get(CHAT_REQUEST_ID_HEADER)).toBe(VALID);
    const body = healthResponseSchema.parse(await response.json());
    expect(body.data.status).toBe("ok");
    expect(body.data.requestId).toBe(VALID);
    expect(body.data.runtime.agentMode).toMatch(/live_llm|offline_fixture/);
    expect(body.data.runtime.authMode).toMatch(
      /bearer_and_session|not_configured/
    );
    expect(body.data.runtime.storageMode).toMatch(
      /d1|memory|memory_jsonl|unknown/
    );
    const serialized = JSON.stringify(body);
    expect(serialized).not.toMatch(/ADMIN_API_TOKEN|SESSION_SECRET/i);
  });
});
