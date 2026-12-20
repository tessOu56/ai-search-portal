import { render, screen } from "@testing-library/react";
import { forwardRef, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { DashboardView } from "./DashboardView";
import { WorkspaceSessionProvider } from "./WorkspaceSession";

vi.mock("react-router", () => ({
  Link: ({ to, children, ...props }: { to: string; children: ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  Form: forwardRef<HTMLFormElement, { children: ReactNode }>(
    ({ children }, ref) => <form ref={ref}>{children}</form>
  ),
  useRouteLoaderData: () => ({ locale: "en", version: "0.0.0" }),
  useLocation: () => ({ pathname: "/", search: "?view=dashboard" }),
  useSearchParams: () => [new URLSearchParams("view=dashboard"), vi.fn()],
}));

vi.mock("~/shared/i18n/context", () => ({
  useI18n: () => ({
    t: (key: string, vars?: Record<string, string>) => {
      const labels = new Map<string, string>([
        ["overview.eyebrow", "Workspace overview"],
        ["overview.title", "What data do you need today?"],
        ["overview.desc", "Ask one of these questions."],
        ["overview.ask", "Ask this"],
        ["overview.browse", "Look it up yourself"],
        ["overview.pii.title", "Personal data and access"],
        ["overview.pii.desc", "See which records include personal data."],
        ["overview.lineage.title", "Where a record comes from"],
        ["overview.lineage.desc", "Trace a customer record."],
        ["overview.orders.title", "Order data and interfaces"],
        ["overview.orders.desc", "Find order datasets and APIs."],
        ["overview.browse.title", "Browse without asking"],
        ["overview.browse.desc", "Open the catalog or sample dishes."],
        ["overview.live.title", "Open LIVE demos in this ecosystem"],
        ["overview.live.desc", "Portal stays a directory plus RAG redirect."],
        ["overview.live.events", "nx Events (LIVE)"],
        ["overview.live.plinthLot", "Plinth sample lot (LIVE)"],
        ["overview.live.plinthAuctions", "Plinth auctions (LIVE)"],
        ["overview.live.vueLab", "Vue recipe lab (LIVE)"],
        [
          "overview.live.foodNote",
          "Dishes and recipes stay loader demo pages on this Portal (no fake REST).",
        ],
        [
          "home.composer.suggest.1",
          "Which datasets contain PII and what access do I need?",
        ],
        [
          "home.composer.suggest.2",
          "What is the upstream lineage of customer_profile?",
        ],
        ["home.composer.suggest.3", "Find APIs and datasets related to orders"],
        ["home.section.browse.catalog", "Catalog search"],
        ["home.section.browse.assets", "Data assets"],
        ["home.section.browse.dishes", "Demo catalog: dishes"],
        ["home.section.browse.vueLab", "Vue recipe lab (LIVE)"],
        ["app.title", "AI Search Portal"],
        ["footer.copyright", `© ${vars?.year ?? "2026"} AI Search Portal`],
        ["footer.version", "v0.0.0"],
        ["footer.sitemap", "Site map"],
        ["footer.vitals", "Web Vitals"],
        ["footer.synthetic", "Demo data"],
        ["footer.synthetic.hint", "Synthetic catalog."],
        ["footer.demo_roles", "Demo roles"],
        ["footer.demo_roles.hint", "Not auth."],
        ["release-notes.footer.link", "Release notes"],
        ["locale.switch", "Language"],
        ["locale.zh-TW", "繁體中文"],
        ["locale.en", "English"],
        ["theme.switch", "Theme"],
        ["theme.toLight", "Switch to light"],
        ["theme.toDark", "Switch to dark"],
        ["theme.mode.light", "Light"],
        ["theme.mode.dark", "Dark"],
      ]);
      return labels.get(key) ?? key;
    },
  }),
}));

describe("DashboardView", () => {
  it("presents business queries instead of empty metrics", () => {
    render(
      <WorkspaceSessionProvider>
        <DashboardView />
      </WorkspaceSessionProvider>
    );
    expect(screen.getByText("Workspace overview")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "What data do you need today?" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Personal data and access" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Where a record comes from" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Order data and interfaces" })
    ).toBeInTheDocument();
    expect(
      screen.queryByText("No data source connected")
    ).not.toBeInTheDocument();
    const askLinks = screen.getAllByRole("link", { name: "Ask this" });
    expect(askLinks[0]).toHaveAttribute(
      "href",
      `/?q=${encodeURIComponent("Which datasets contain PII and what access do I need?")}`
    );
    const browseLinks = screen.getAllByRole("link", {
      name: "Look it up yourself",
    });
    expect(browseLinks[0]).toHaveAttribute("href", "/metadata?q=PII");
    expect(browseLinks[1]).toHaveAttribute(
      "href",
      "/metadata?q=customer_profile"
    );
    expect(browseLinks[2]).toHaveAttribute(
      "href",
      "/catalog-search?q=orders&pack=metalcraft-studio"
    );
    expect(
      screen.getByRole("heading", { name: "Browse without asking" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Catalog search" })
    ).toHaveAttribute("href", "/catalog-search");
    expect(screen.getByRole("link", { name: "Data assets" })).toHaveAttribute(
      "href",
      "/metadata"
    );
    expect(
      screen.getByRole("link", { name: "Demo catalog: dishes" })
    ).toHaveAttribute("href", "/dishes");
    expect(
      screen.getByRole("heading", { name: "Open LIVE demos in this ecosystem" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "nx Events (LIVE)" })
    ).toHaveAttribute(
      "href",
      "https://nx-event-portal.vercel.app/zh-TW/events"
    );
    expect(
      screen.getByRole("link", { name: "Plinth sample lot (LIVE)" })
    ).toHaveAttribute(
      "href",
      "https://metalcraft-storefront-eta.vercel.app/en/lots/lot-1"
    );
    expect(
      screen.getByRole("link", { name: /Vue recipe lab/ })
    ).toHaveAttribute(
      "href",
      "https://tessou56.github.io/vue-motion-sandbox/recipes"
    );
    expect(
      screen.getByText(
        "Dishes and recipes stay loader demo pages on this Portal (no fake REST)."
      )
    ).toBeInTheDocument();
  });
});
