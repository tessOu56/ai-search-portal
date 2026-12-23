import type { LoaderFunctionArgs } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { loader } from "~/routes/access-requests.review";
import {
  applyTestAuthEnv,
  bearer,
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
  });

  afterEach(() => {
    applyTestAuthEnv();
  });

  it("does not expose the live queue or export to logged-out visitors", async () => {
    const result = unwrapLoaderData(
      await loader(args(new Request("http://localhost/access-requests/review")))
    );
    expect(result.canReview).toBe(false);
    expect(result.canExport).toBe(false);
    expect(result.pending).toEqual([]);
    expect(result.publicDemoPending.length).toBeGreaterThan(0);
  });

  it("loads the live queue for a signed-in reviewer", async () => {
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
    expect(result.pending.length).toBeGreaterThan(0);
    expect(result.publicDemoPending).toEqual([]);
  });
});
