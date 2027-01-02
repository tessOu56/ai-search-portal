import type { LoaderFunctionArgs } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { loader } from "~/routes/access-requests.review";
import {
  createAccessApplication,
  GOVERNANCE_SEED_APPLICATIONS,
  resetAccessApplicationStore,
} from "~/services/access-request-store.server";
import {
  applyTestAuthEnv,
  bearer,
  TEST_REQUESTER_TOKEN,
  TEST_REVIEWER_TOKEN,
} from "~/test/auth-fixtures";

type ReviewLoaderData = {
  pending: Array<{ id: string }>;
  publicDemoPending: Array<{ id: string }>;
  canReview: boolean;
  canExport: boolean;
};

function args(request: Request): LoaderFunctionArgs {
  return { request, params: {}, context: {} } as LoaderFunctionArgs;
}

function unwrapLoaderData(value: unknown): ReviewLoaderData {
  if (
    value &&
    typeof value === "object" &&
    "data" in value &&
    (value as { data: ReviewLoaderData }).data &&
    typeof (value as { data: ReviewLoaderData }).data === "object"
  ) {
    return (value as { data: ReviewLoaderData }).data;
  }
  return value as ReviewLoaderData;
}

describe("/access-requests/review loader", () => {
  beforeEach(() => {
    applyTestAuthEnv();
    resetAccessApplicationStore();
  });

  afterEach(() => {
    applyTestAuthEnv();
    resetAccessApplicationStore();
  });

  const LIVE_PENDING_ID = "injected-live-pending-1";
  const seedPendingIds = GOVERNANCE_SEED_APPLICATIONS.filter(
    (row) => row.status === "pending_approval"
  ).map((row) => row.id);

  function insertLivePendingApplication() {
    createAccessApplication({
      id: LIVE_PENDING_ID,
      assetId: "tbl-customer-profile",
      assetName: "dim_customer_profile",
      purpose: "marketing",
      role: "analyst",
      requesterId: "principal:injected-requester",
      status: "pending_approval",
      owner: "crm-owner@metalcraft.demo",
      decision: {
        allow: false,
        need_approval: true,
        mask_fields: ["email"],
        require_audit: false,
        decision_id: "dec-injected-live-pending-1",
        reasons: ["test: live queue row"],
      },
    });
  }

  it("does not expose the live queue or export to logged-out visitors", async () => {
    insertLivePendingApplication();
    const result = unwrapLoaderData(
      await loader(args(new Request("http://localhost/access-requests/review")))
    );
    expect(result.canReview).toBe(false);
    expect(result.canExport).toBe(false);
    expect(result.pending).toEqual([]);
    expect(result.publicDemoPending.map((row) => row.id).sort()).toEqual(
      [...seedPendingIds].sort()
    );
    expect(result.publicDemoPending.map((row) => row.id)).not.toContain(
      LIVE_PENDING_ID
    );
  });

  it("hides the live queue and export from a signed-in requester", async () => {
    insertLivePendingApplication();
    const result = unwrapLoaderData(
      await loader(
        args(
          new Request("http://localhost/access-requests/review", {
            headers: { Authorization: bearer(TEST_REQUESTER_TOKEN) },
          })
        )
      )
    );
    expect(result.canReview).toBe(false);
    expect(result.canExport).toBe(false);
    expect(result.pending).toEqual([]);
    expect(result.publicDemoPending).toEqual([]);
  });

  it("loads the live queue for a signed-in reviewer", async () => {
    insertLivePendingApplication();
    const result = unwrapLoaderData(
      await loader(
        args(
          new Request("http://localhost/access-requests/review", {
            headers: { Authorization: bearer(TEST_REVIEWER_TOKEN) },
          })
        )
      )
    );
    expect(result.canReview).toBe(true);
    expect(result.canExport).toBe(true);
    expect(result.pending.map((row) => row.id)).toContain(LIVE_PENDING_ID);
    expect(result.publicDemoPending).toEqual([]);
  });
});
