import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { HomeLanding } from "./HomeLanding";

vi.mock("react-router", () => ({
  useLocation: () => ({ pathname: "/", search: "" }),
  useRouteLoaderData: () => ({
    demoLoginEnabled: true,
    sessionAuthRole: null,
  }),
  Link: ({
    to,
    children,
    ...props
  }: {
    to: string;
    children: ReactNode;
    className?: string;
  }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("motion/react", () => ({
  motion: {
    div: ({
      children,
      className,
    }: {
      children?: ReactNode;
      className?: string;
    }) => <div className={className}>{children}</div>,
    h1: ({
      children,
      className,
    }: {
      children?: ReactNode;
      className?: string;
    }) => <h1 className={className}>{children}</h1>,
    p: ({
      children,
      className,
    }: {
      children?: ReactNode;
      className?: string;
    }) => <p className={className}>{children}</p>,
  },
}));

vi.mock("~/shared/utils/prefers-reduced-motion", () => ({
  usePrefersReducedMotion: () => true,
}));

vi.mock("~/shared/i18n/context", () => ({
  useI18n: () => ({
    locale: "en",
    t: (key: string, vars?: Record<string, string>) => {
      const labels = new Map<string, string>([
        ["app.title", "AI Search Portal"],
        ["home.eyebrow", "AI Search Portal"],
        ["home.title", "Find data you can use with one question."],
        ["home.tagline", "Ask, then act with sources."],
        ["home.composer.label", "Ask a question"],
        ["chat.submit", "Send"],
        ["chat.placeholder", "Type a question"],
        ["home.composer.hint.1", "Ask about PII access"],
        ["home.composer.hint.2", "Trace a dataset"],
        ["home.composer.hint.3", "Find related APIs"],
        ["home.composer.suggest.1", "Which datasets contain PII?"],
        ["home.composer.suggest.2", "What is the upstream lineage?"],
        ["home.composer.suggest.3", "Find APIs related to orders"],
        ["home.cta.tour", "30-second tour"],
        ["home.cta.catalog", "Browse catalog"],
        ["home.tour.title", "Take a 30-second tour"],
        ["home.tour.desc", "See how to find an API."],
        ["home.tour.step1", "Find the order API"],
        ["home.tour.step2", "See its upstream table"],
        ["home.tour.step3", "View upstream customer_profile access status"],
        ["home.workbench.title", "Workbench"],
        ["home.workbench.pending", "Pending requests: {count}"],
        ["home.workbench.reviewQueue", "Review queue: {count}"],
        ["home.workbench.suggested", "Suggested assets"],
        ["nav.my-requests", "My requests"],
        ["nav.access-review", "Access review"],
        ["composer.voice.start", "Voice input"],
        ["composer.voice.stop", "Stop voice input"],
        ["composer.voice.listening", "Listening"],
        ["composer.voice.denied", "Microphone permission denied"],
        ["composer.voice.error", "Voice recognition failed"],
        ["composer.voice.privacy", "Speech may be sent to the browser vendor"],
        [
          "guest.boundary.catalogAi",
          "Guests can search the catalog; AI Q&A requires demo sign-in",
        ],
        ["guest.boundary.demoSignIn", "Demo sign-in"],
        ["guest.boundary.manualSearch", "Open catalog search"],
      ]);
      let value = labels.get(key) ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          value = value.replaceAll(`{${k}}`, v);
        }
      }
      return value;
    },
  }),
}));

describe("HomeLanding", () => {
  it("shows one composer and golden questions without empty evidence cards", () => {
    render(<HomeLanding onAsk={vi.fn()} />);
    expect(screen.getByLabelText("Ask a question")).toBeInTheDocument();
    expect(screen.getByText("AI Search Portal")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: "Find data you can use with one question.",
      })
    ).toBeInTheDocument();
    expect(screen.getAllByTestId("golden-question")).toHaveLength(3);
    expect(screen.queryByTestId("home-start-demo")).not.toBeInTheDocument();
    expect(screen.queryByTestId("home-cta-demo")).not.toBeInTheDocument();
    expect(screen.getByTestId("home-cta-tour")).toHaveAttribute(
      "href",
      "/catalog-search?q=daily+orders&pack=metalcraft-studio&task=daily-orders"
    );
    expect(screen.getByTestId("home-tour-step-1")).toHaveAttribute(
      "href",
      "/metadata/api-orders-status-public?pack=metalcraft-studio&catQ=daily%20orders&catPack=metalcraft-studio&catTask=daily-orders"
    );
    expect(screen.getByTestId("home-tour-step-3")).toHaveAttribute(
      "href",
      "/metadata/tbl-customer-profile?pack=metalcraft-studio&catQ=daily%20orders&catPack=metalcraft-studio&catTask=daily-orders"
    );
    expect(screen.getByTestId("home-cta-catalog")).toBeInTheDocument();
    expect(screen.getByTestId("guest-boundary-catalog-search")).toHaveAttribute(
      "href",
      "/catalog-search"
    );
    expect(screen.getByTestId("home-workbench")).toBeInTheDocument();
    const featured = screen.getByTestId("home-featured-daily-orders");
    expect(featured).toBeInTheDocument();
    const heading = screen.getByRole("heading", { level: 1 });
    expect(
      featured.compareDocumentPosition(heading) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      screen.getByTestId("home-task-daily-order-counts")
    ).toBeInTheDocument();
    expect(screen.queryByTestId("home-pending-count")).not.toBeInTheDocument();
    expect(screen.queryByTestId("assistant-turn")).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("chat-continue-catalog")
    ).not.toBeInTheDocument();
    expect(screen.queryByText("chat.summary.title")).not.toBeInTheDocument();
    expect(screen.queryByText("chat.sources.title")).not.toBeInTheDocument();
    expect(screen.queryByText("chat.next.title")).not.toBeInTheDocument();
  });
});
