import {
  parseChatRequestId,
  resolveChatRequestId,
} from "@ai-search-portal/contracts";
import { describe, expect, it } from "vitest";

describe("resolveChatRequestId", () => {
  const valid = "00000000-0000-4000-8000-000000000001";

  it("prefers X-Request-Id over query", () => {
    const other = "00000000-0000-4000-8000-000000000002";
    expect(resolveChatRequestId({ header: valid, query: other })).toBe(valid);
  });

  it("falls back to query then generates", () => {
    expect(resolveChatRequestId({ query: valid })).toBe(valid);
    expect(parseChatRequestId("not-a-uuid")).toBeUndefined();
    const generated = resolveChatRequestId({});
    expect(generated).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    );
  });
});
