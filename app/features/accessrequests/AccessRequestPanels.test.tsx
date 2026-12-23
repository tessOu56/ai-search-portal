import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import type { AccessApplicationContract } from "~/shared/contracts";

import { AccessRequestReviewPanel } from "./AccessRequestPanels";

const DEMO_PENDING: AccessApplicationContract = {
  id: "seed-req-pending-1",
  assetId: "tbl-customer-profile",
  assetName: "dim_customer_profile",
  purpose: "marketing",
  role: "analyst",
  requesterId: "principal:requester",
  status: "pending_approval",
  permissionStatus: "pending",
  owner: "crm-owner@metalcraft.demo",
  createdAt: "2026-08-09T02:00:00.000Z",
  updatedAt: "2026-08-09T02:00:00.000Z",
  decision: {
    allow: false,
    need_approval: true,
    mask_fields: ["email", "phone"],
    require_audit: false,
    decision_id: "dec-seed-pending-1",
    reasons: ["policy: analyst requires approval for PII datasets"],
  },
};

vi.mock("react-router", () => ({
  Link: ({ to, children, ...props }: { to: string; children: ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  Form: ({ children, ...props }: { children: ReactNode }) => (
    <form {...props}>{children}</form>
  ),
  useNavigation: () => ({ state: "submitting", location: undefined }),
  useFetcher: () => ({
    state: "idle",
    data: undefined,
    Form: ({ children, ...props }: { children: ReactNode }) => (
      <form {...props}>{children}</form>
    ),
  }),
}));

vi.mock("~/shared/i18n/context", () => ({
  useI18n: () => ({
    t: (key: string) => {
      const labels = new Map([
        ["nav.access-review", "Access review"],
        ["access-review.lead", "Owner queue"],
        ["access-review.empty.title", "No pending approvals"],
        ["access-review.empty.desc", "New requests will show up here."],
        ["access-review.empty.action", "Browse data assets"],
        ["access-review.empty.track", "Track my requests"],
        ["access-review.noPermission", "You do not have review permission."],
        ["access-review.demo.title", "Public demo samples"],
        [
          "access-review.demo.lead",
          "These rows are public demo samples, not the live review queue.",
        ],
        ["governance.export.aria", "Export"],
        ["governance.export.json", "JSON"],
        ["governance.export.csv", "CSV"],
        ["session.demoCallout", "Demo persona"],
        ["session.demoLabel", "Demo session:"],
        ["session.roleAria", "Demo session role"],
        ["applications.loading", "Loading applications"],
      ]);
      return labels.get(key) ?? key;
    },
  }),
}));

describe("AccessRequestReviewPanel", () => {
  it("empty state offers catalog and requester next steps", () => {
    render(<AccessRequestReviewPanel pending={[]} sessionRole="owner" />);
    expect(screen.getByTestId("access-review-empty-state")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Browse data assets" })
    ).toHaveAttribute("href", "/metadata");
    expect(
      screen.getByRole("link", { name: "Track my requests" })
    ).toHaveAttribute("href", "/my-apis?sessionRole=requester");
    expect(screen.queryByLabelText("Loading applications")).toBeNull();
  });

  it("hides the real queue and export for logged-out visitors", () => {
    render(
      <AccessRequestReviewPanel
        pending={[]}
        publicDemoPending={[DEMO_PENDING]}
        sessionRole="owner"
        canReviewAuth={false}
        canExport={false}
      />
    );
    expect(screen.getByTestId("access-review-denied")).toBeTruthy();
    expect(screen.getByTestId("access-review-empty-state")).toBeTruthy();
    expect(screen.getByTestId("access-review-public-demo")).toBeTruthy();
    expect(screen.queryByTestId("access-review-queue")).toBeNull();
    expect(screen.queryByTestId("governance-export-access")).toBeNull();
    expect(
      screen.getByText(
        "These rows are public demo samples, not the live review queue."
      )
    ).toBeTruthy();
  });

  it("does not render a live queue or export for a signed-in non-reviewer", () => {
    render(
      <AccessRequestReviewPanel
        pending={[DEMO_PENDING]}
        publicDemoPending={[]}
        sessionRole="owner"
        canReviewAuth={false}
        canExport={false}
      />
    );
    expect(screen.queryByTestId("access-review-queue")).toBeNull();
    expect(screen.queryByTestId("governance-export-access")).toBeNull();
    expect(screen.getByTestId("access-review-denied")).toBeTruthy();
  });
});
