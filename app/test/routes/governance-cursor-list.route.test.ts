import { sliceCursorPage } from "@ai-search-portal/governance-domain";
import { beforeEach, describe, expect, it } from "vitest";

import { loader as auditLoader } from "~/routes/api.audit";
import { loader as accessLoader } from "~/routes/api.metadata.access-requests";
import {
  appendAuditEvent,
  resetAuditLogForTest,
} from "~/services/audit-log.server";
import {
  listAccessApplicationsResponseSchema,
  listAuditEventsResponseSchema,
} from "~/shared/contracts";
import { authHeaders, TEST_ADMIN_TOKEN } from "~/test/auth-fixtures";

describe("governance cursor list APIs", () => {
  beforeEach(() => {
    resetAuditLogForTest();
    for (let index = 0; index < 5; index += 1) {
      appendAuditEvent({
        action: "access_request.submit",
        actor: { role: "analyst", id: `user-${index}` },
        resource: { type: "metadata_asset", id: `asset-${index}` },
        decisionId: `dec-${index}`,
        outcome: index % 2 === 0 ? "pending_approval" : "approved",
        requireAudit: true,
        reasons: [`reason-${index}`],
      });
    }
  });

  it("GET /api/audit backward compatible without cursor params", async () => {
    const response = await auditLoader({
      request: new Request("http://localhost/api/audit?limit=2", {
        headers: authHeaders(TEST_ADMIN_TOKEN),
      }),
      params: {},
      context: {},
    } as never);
    expect(response.status).toBe(200);
    const body = listAuditEventsResponseSchema.parse(await response.json());
    expect(body.data).toHaveLength(2);
    expect(body.total).toBe(5);
    expect(body.meta).toBeUndefined();
  });

  it("GET /api/audit filters and paginates with structured meta", async () => {
    const first = await auditLoader({
      request: new Request(
        "http://localhost/api/audit?listMode=cursor&limit=2",
        { headers: authHeaders(TEST_ADMIN_TOKEN) }
      ),
      params: {},
      context: {},
    } as never);
    const firstBody = listAuditEventsResponseSchema.parse(await first.json());
    expect(firstBody.meta?.totalMatched).toBeGreaterThan(0);
    expect(firstBody.data.length).toBeLessThanOrEqual(2);
    expect(first.headers.get("X-Request-Id")).toBeTruthy();

    const cursor = firstBody.meta?.nextCursor;
    expect(cursor).toBeTruthy();
    if (!cursor) return;
    const second = await auditLoader({
      request: new Request(
        `http://localhost/api/audit?listMode=cursor&limit=2&cursor=${encodeURIComponent(cursor)}`,
        { headers: authHeaders(TEST_ADMIN_TOKEN) }
      ),
      params: {},
      context: {},
    } as never);
    const secondBody = listAuditEventsResponseSchema.parse(await second.json());
    const firstIds = new Set(firstBody.data.map((row) => row.id));
    for (const row of secondBody.data) {
      expect(firstIds.has(row.id)).toBe(false);
    }
  });

  it("GET /api/audit rejects invalid cursor with 400 + X-Request-Id", async () => {
    const response = await auditLoader({
      request: new Request(
        "http://localhost/api/audit?listMode=cursor&cursor=not-valid",
        { headers: authHeaders(TEST_ADMIN_TOKEN) }
      ),
      params: {},
      context: {},
    } as never);
    expect(response.status).toBe(400);
    expect(response.headers.get("X-Request-Id")).toBeTruthy();
    const payload = (await response.json()) as {
      code?: string;
      requestId?: string;
    };
    expect(payload.code).toBe("INVALID_CURSOR");
    expect(payload.requestId).toBeTruthy();
  });

  it("GET /api/metadata/access-requests stays backward compatible", async () => {
    const response = await accessLoader({
      request: new Request("http://localhost/api/metadata/access-requests", {
        headers: authHeaders(TEST_ADMIN_TOKEN),
      }),
      params: {},
      context: {},
    } as never);
    expect(response.status).toBe(200);
    const body = listAccessApplicationsResponseSchema.parse(
      await response.json()
    );
    expect(body.data.length).toBeGreaterThan(0);
    expect(body.meta).toBeUndefined();
  });

  it("deterministic domain cursor slice has no duplicates across pages", () => {
    const sorted = Array.from({ length: 5 }, (_, index) => ({
      row: { id: `id-${index}` },
      sortKey: String(100 - index).padStart(4, "0"),
      id: `id-${index}`,
    }));
    const page1 = sliceCursorPage(sorted, { limit: 2 });
    const page2 = sliceCursorPage(sorted, {
      limit: 2,
      cursor: page1.nextCursor,
    });
    const ids = [...page1.page, ...page2.page].map((row) => row.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
