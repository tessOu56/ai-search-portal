import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LAST_OVERVIEW_STORAGE_KEY } from "~/lib/workspace-mode";

import { WorkspaceSessionProvider } from "./WorkspaceSession";
import { WorkspaceViewSwitcher } from "./WorkspaceViewSwitcher";

const ASK_LABEL = "Ask";
const OVERVIEW_LABEL = "Overview";
const CATALOG_PATH = "/catalog-search";
const ARIA_CURRENT = "aria-current";
const nav = vi.hoisted(() => ({ pathname: "/", search: "" }));

vi.mock("react-router", () => ({
  Link: ({
    to,
    children,
    onClick,
    ...props
  }: {
    to: string;
    children: ReactNode;
    onClick?: () => void;
  }) => (
    <a href={to} onClick={onClick} {...props}>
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
}));

vi.mock("~/shared/i18n/context", () => ({
  useI18n: () => ({
    locale: "zh-TW",
    t: (key: string) => {
      const labels = new Map([
        ["home.nav.ask", ASK_LABEL],
        ["home.nav.overview", OVERVIEW_LABEL],
        ["home.nav.switcher", "Workspace view"],
      ]);
      return labels.get(key) ?? key;
    },
  }),
}));

afterEach(() => {
  nav.pathname = "/";
  nav.search = "";
  sessionStorage.removeItem(LAST_OVERVIEW_STORAGE_KEY);
});

describe("WorkspaceViewSwitcher", () => {
  it("selects Overview on a deep route and always links to /?view=dashboard", () => {
    nav.pathname = CATALOG_PATH;
    nav.search = "";
    render(
      <WorkspaceSessionProvider>
        <WorkspaceViewSwitcher />
      </WorkspaceSessionProvider>
    );
    const ask = screen.getByRole("link", { name: ASK_LABEL });
    const overview = screen.getByRole("link", { name: OVERVIEW_LABEL });
    expect(ask).toHaveAttribute("href", "/");
    expect(ask).not.toHaveAttribute(ARIA_CURRENT, "page");
    expect(overview).toHaveAttribute(ARIA_CURRENT, "page");
    expect(overview).toHaveAttribute("href", "/?view=dashboard");
  });

  it("from Ask, Overview still goes to the dashboard home", () => {
    sessionStorage.setItem(LAST_OVERVIEW_STORAGE_KEY, "/metadata");
    nav.pathname = "/";
    nav.search = "";
    render(
      <WorkspaceSessionProvider>
        <WorkspaceViewSwitcher />
      </WorkspaceSessionProvider>
    );
    expect(screen.getByRole("link", { name: ASK_LABEL })).toHaveAttribute(
      ARIA_CURRENT,
      "page"
    );
    expect(screen.getByRole("link", { name: OVERVIEW_LABEL })).toHaveAttribute(
      "href",
      "/?view=dashboard"
    );
  });
});
