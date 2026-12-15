import { describe, expect, it } from "vitest";

import type { AccessApplicationContract } from "~/shared/contracts";
import { accessApplicationSchema } from "~/shared/contracts";
import governanceApplicationsV1 from "~/test/datasets/v1/governance-applications.json";

import {
  accessApplicationMatchesContext,
  findLatestMatchingAccessApplication,
  isPendingApprovalApplication,
} from "./access-application-match";

const REQUESTER = "principal:requester";
const CUSTOMERS = "tbl-customer-profile";

const GOVERNANCE_SEED_APPLICATIONS: AccessApplicationContract[] =
  governanceApplicationsV1.map((row) => accessApplicationSchema.parse(row));

function app(
  overrides: Partial<AccessApplicationContract> &
    Pick<AccessApplicationContract, "id">
): AccessApplicationContract {
  const base = GOVERNANCE_SEED_APPLICATIONS[0];
  return { ...base, ...overrides };
}

describe("accessApplicationMatchesContext", () => {
  it("matches when requester, asset, purpose, and role align", () => {
    const row = app({
      id: "x",
      assetId: CUSTOMERS,
      requesterId: REQUESTER,
      purpose: "marketing",
      role: "analyst",
    });
    expect(
      accessApplicationMatchesContext(row, {
        assetId: CUSTOMERS,
        requesterId: REQUESTER,
        purpose: "marketing",
        role: "analyst",
      })
    ).toBe(true);
  });

  it("does not match when purpose differs (marketing vs analytics)", () => {
    const row = app({
      id: "x",
      assetId: CUSTOMERS,
      requesterId: REQUESTER,
      purpose: "marketing",
      role: "analyst",
    });
    expect(
      accessApplicationMatchesContext(row, {
        assetId: CUSTOMERS,
        requesterId: REQUESTER,
        purpose: "analytics",
        role: "analyst",
      })
    ).toBe(false);
  });

  it("does not match when role differs", () => {
    const row = app({
      id: "x",
      assetId: CUSTOMERS,
      requesterId: REQUESTER,
      purpose: "analytics",
      role: "analyst",
    });
    expect(
      accessApplicationMatchesContext(row, {
        assetId: CUSTOMERS,
        requesterId: REQUESTER,
        purpose: "analytics",
        role: "engineer",
      })
    ).toBe(false);
  });
});

describe("findLatestMatchingAccessApplication", () => {
  it("returns seed marketing pending for marketing context only", () => {
    const pendingMarketing = GOVERNANCE_SEED_APPLICATIONS.find(
      (r) => r.id === "seed-req-pending-1"
    );
    expect(pendingMarketing).toBeDefined();

    const analyticsMatch = findLatestMatchingAccessApplication(
      GOVERNANCE_SEED_APPLICATIONS,
      {
        assetId: CUSTOMERS,
        requesterId: REQUESTER,
        purpose: "analytics",
        role: "analyst",
      }
    );
    expect(analyticsMatch).toBeNull();

    const marketingMatch = findLatestMatchingAccessApplication(
      GOVERNANCE_SEED_APPLICATIONS,
      {
        assetId: CUSTOMERS,
        requesterId: REQUESTER,
        purpose: "marketing",
        role: "analyst",
      }
    );
    expect(marketingMatch?.id).toBe("seed-req-pending-1");
    if (!marketingMatch) throw new Error("expected marketing pending match");
    expect(isPendingApprovalApplication(marketingMatch)).toBe(true);
  });
});
