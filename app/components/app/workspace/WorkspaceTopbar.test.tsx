import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { WorkspaceSessionProvider } from "./WorkspaceSession";
import { WorkspaceTopbar } from "./WorkspaceTopbar";

const APP_TITLE = "AI Search Portal";
const nav = vi.hoisted(() => ({ pathname: "/", search: "" }));

const rootData = vi.hoisted(() => ({
  sessionAuthRole: null as "requester" | "reviewer" | "admin" | null,
}));

vi.mock("react-router", () => ({
  Link: ({ to, children, ...props }: { to: string; children: ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useLocation: () => ({ pathname: nav.pathname, search: nav.search }),
  useSearchParams: () => [
    new URLSearchParams(
      nav.search.startsWith("?") ? nav.search.slice(1) : nav.search
    ),
    vi.fn(),
  ],
  useRouteLoaderData: () => rootData,
}));

vi.mock("~/components/ui/BrandMark", () => ({
  BrandMark: ({ wordmark }: { wordmark: string }) => <span>{wordmark}</span>,
}));

vi.mock("~/shared/i18n/context", () => ({
  useI18n: () => ({
    locale: "zh-TW",
    t: (key: string) => {
      const labels = new Map([
        ["app.title", APP_TITLE],
        ["home.nav.ask", "Ask"],
        ["home.nav.overview", "Overview"],
        ["home.nav.switcher", "Workspace view"],
        ["nav.audit-trail", "Audit trail"],
        ["chrome.search", "Search datasets, APIs, and terms"],
      ]);
      return labels.get(key) ?? key;
    },
  }),
}));

afterEach(() => {
  nav.pathname = "/";
  nav.search = "";
  rootData.sessionAuthRole = null;
});

describe("WorkspaceTopbar", () => {
  it("keeps brand on Overview home from a deep page", () => {
    nav.pathname = "/catalog-search";
    render(
      <WorkspaceSessionProvider>
        <WorkspaceTopbar />
      </WorkspaceSessionProvider>
    );
    expect(screen.getByRole("link", { name: APP_TITLE })).toHaveAttribute(
      "href",
      "/?view=dashboard"
    );
  });

  it("shows admin audit nav entry when signed in as admin", () => {
    rootData.sessionAuthRole = "admin";
    render(
      <WorkspaceSessionProvider>
        <WorkspaceTopbar />
      </WorkspaceSessionProvider>
    );
    const link = screen.getByTestId("topnav-admin-audit");
    expect(link).toHaveAttribute("href", "/access-requests/audit");
    expect(link).toHaveTextContent("Audit trail");
  });

  it("hides admin audit nav entry for requester", () => {
    rootData.sessionAuthRole = "requester";
    render(
      <WorkspaceSessionProvider>
        <WorkspaceTopbar />
      </WorkspaceSessionProvider>
    );
    expect(screen.queryByTestId("topnav-admin-audit")).toBeNull();
  });

  it("opens catalog search from the chrome search link", () => {
    render(
      <WorkspaceSessionProvider>
        <WorkspaceTopbar />
      </WorkspaceSessionProvider>
    );
    expect(
      screen.getByRole("link", { name: "Search datasets, APIs, and terms" })
    ).toHaveAttribute("href", "/catalog-search");
  });

  it("keeps brand on Ask home while asking", () => {
    nav.pathname = "/";
    nav.search = "";
    render(
      <WorkspaceSessionProvider>
        <WorkspaceTopbar />
      </WorkspaceSessionProvider>
    );
    expect(screen.getByRole("link", { name: APP_TITLE })).toHaveAttribute(
      "href",
      "/"
    );
  });
});
