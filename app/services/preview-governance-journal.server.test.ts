import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  createAccessApplication,
  listAccessApplications,
  resetAccessApplicationStore,
} from "./access-request-store.server";
import {
  appendAuditEvent,
  listAuditEvents,
  resetAuditLogForTest,
} from "./audit-log.server";
import {
  PREVIEW_GOVERNANCE_COOKIE,
  runWithPreviewGovernance,
} from "./preview-governance-journal.server";

const CUSTOMER_ASSET_ID = "tbl-customer-profile";
const CUSTOMER_ASSET_NAME = "dim_customer_profile";
const REQUESTER_ID = "principal:requester";
const ORIGINAL_JOURNAL = process.env.PREVIEW_GOVERNANCE_JOURNAL;
const ORIGINAL_SECRET = process.env.SESSION_SECRET;
const ORIGINAL_VERCEL = process.env.VERCEL;

function requestWithCookie(cookie?: string): Request {
  return new Request("https://preview.example/my-apis", {
    headers: cookie ? { Cookie: cookie } : undefined,
  });
}

function cookieFrom(result: unknown): string | undefined {
  if (result instanceof Response) {
    return result.headers.get("Set-Cookie") ?? undefined;
  }
  if (typeof result === "object" && result !== null && "init" in result) {
    const headers = (result as { init?: { headers?: HeadersInit } }).init
      ?.headers;
    if (!headers) return undefined;
    return new Headers(headers).get("Set-Cookie") ?? undefined;
  }
  return undefined;
}

describe("preview governance journal", () => {
  beforeEach(() => {
    process.env.PREVIEW_GOVERNANCE_JOURNAL = "1";
    process.env.SESSION_SECRET = "journal-test-secret";
    delete process.env.VERCEL;
    resetAccessApplicationStore();
    resetAuditLogForTest();
  });

  afterEach(() => {
    if (ORIGINAL_JOURNAL === undefined) {
      delete process.env.PREVIEW_GOVERNANCE_JOURNAL;
    } else {
      process.env.PREVIEW_GOVERNANCE_JOURNAL = ORIGINAL_JOURNAL;
    }
    if (ORIGINAL_SECRET === undefined) {
      delete process.env.SESSION_SECRET;
    } else {
      process.env.SESSION_SECRET = ORIGINAL_SECRET;
    }
    if (ORIGINAL_VERCEL === undefined) {
      delete process.env.VERCEL;
    } else {
      process.env.VERCEL = ORIGINAL_VERCEL;
    }
    resetAccessApplicationStore();
    resetAuditLogForTest();
  });

  it("restores a submitted request and audit event after memory is wiped", async () => {
    const created = await runWithPreviewGovernance(
      requestWithCookie(),
      undefined,
      () => {
        const row = createAccessApplication({
          id: "req-preview-1",
          assetId: CUSTOMER_ASSET_ID,
          assetName: CUSTOMER_ASSET_NAME,
          purpose: "operations",
          role: "analyst",
          requesterId: REQUESTER_ID,
          status: "pending_approval",
          owner: "crm-owner@metalcraft.demo",
        });
        appendAuditEvent({
          action: "access_request.submit",
          actor: { role: "analyst", id: REQUESTER_ID },
          resource: { type: "metadata_asset", id: CUSTOMER_ASSET_ID },
          decisionId: "dec-preview-1",
          requestId: row.id,
          outcome: "pending_approval",
          requireAudit: false,
          reasons: ["preview journal"],
        });
        return new Response("ok");
      }
    );

    const setCookie = cookieFrom(created);
    expect(setCookie).toContain(`${PREVIEW_GOVERNANCE_COOKIE}=`);
    const journalCookie = setCookie?.split(";")[0];
    expect(journalCookie).toBeTruthy();

    resetAccessApplicationStore();
    resetAuditLogForTest();
    expect(
      listAccessApplications().some((row) => row.id === "req-preview-1")
    ).toBe(false);
    expect(listAuditEvents().total).toBe(0);

    const restored = await runWithPreviewGovernance(
      requestWithCookie(journalCookie),
      undefined,
      () => ({
        pending: listAccessApplications({ pendingOnly: true }).map(
          (row) => row.id
        ),
        audit: listAuditEvents().total,
      })
    );

    expect(restored).toEqual(
      expect.objectContaining({
        data: expect.objectContaining({
          audit: 1,
          pending: expect.arrayContaining(["req-preview-1"]),
        }),
      })
    );
  });

  it("does not leak one browser journal into a request without that cookie", async () => {
    const created = await runWithPreviewGovernance(
      requestWithCookie(),
      undefined,
      () => {
        createAccessApplication({
          id: "req-preview-isolated",
          assetId: CUSTOMER_ASSET_ID,
          assetName: CUSTOMER_ASSET_NAME,
          purpose: "operations",
          role: "analyst",
          requesterId: REQUESTER_ID,
          status: "pending_approval",
          owner: "crm-owner@metalcraft.demo",
        });
        return new Response("ok");
      }
    );
    expect(cookieFrom(created)).toContain(PREVIEW_GOVERNANCE_COOKIE);

    const other = await runWithPreviewGovernance(
      requestWithCookie(),
      undefined,
      () =>
        listAccessApplications().some(
          (row) => row.id === "req-preview-isolated"
        )
    );
    expect(other).toBe(false);
  });

  it("ignores a tampered journal cookie", async () => {
    const created = await runWithPreviewGovernance(
      requestWithCookie(),
      undefined,
      () => {
        createAccessApplication({
          id: "req-preview-tamper",
          assetId: CUSTOMER_ASSET_ID,
          assetName: CUSTOMER_ASSET_NAME,
          purpose: "operations",
          role: "analyst",
          requesterId: REQUESTER_ID,
          status: "pending_approval",
          owner: "crm-owner@metalcraft.demo",
        });
        return new Response("ok");
      }
    );
    const raw = cookieFrom(created)?.split(";")[0] ?? "";
    const tampered = `${raw.slice(0, -2)}aa`;

    const restored = await runWithPreviewGovernance(
      requestWithCookie(tampered),
      undefined,
      () =>
        listAccessApplications().some((row) => row.id === "req-preview-tamper")
    );
    expect(restored).toMatchObject({ data: false });
    expect(cookieFrom(restored)).toContain("Max-Age=0");
  });

  it("leaves local memory alone when the journal is off", async () => {
    delete process.env.PREVIEW_GOVERNANCE_JOURNAL;
    createAccessApplication({
      id: "req-local-memory",
      assetId: "tbl-orders",
      assetName: "fact_orders",
      purpose: "analytics",
      role: "analyst",
      requesterId: REQUESTER_ID,
      status: "draft",
      owner: "commerce-owner@metalcraft.demo",
    });

    const result = await runWithPreviewGovernance(
      requestWithCookie(),
      undefined,
      () =>
        listAccessApplications().some((row) => row.id === "req-local-memory")
    );
    expect(result).toBe(true);
  });
});
