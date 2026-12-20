import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { AiFallbackPanel } from "./AiFallbackPanel";

vi.mock("react-router", () => ({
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
  useLocation: () => ({ pathname: "/", search: "" }),
  useRouteLoaderData: () => ({ demoLoginEnabled: true }),
}));

vi.mock("~/shared/i18n/context", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, string>) => {
      if (key === "chat.fallback.action.query" && params?.query) {
        return `Search catalog for “${params.query}”`;
      }
      if (key === "chat.fallback.metadata.query" && params?.query) {
        return `Search metadata for “${params.query}”`;
      }
      const labels = new Map<string, string>([
        ["chat.fallback.title", "AI is unavailable — continue manually"],
        ["chat.fallback.description", "Your input is preserved."],
        ["chat.fallback.eyebrow", "Manual path"],
        ["chat.fallback.section.primary", "Continue with your query"],
        ["chat.fallback.section.filters", "Filters"],
        ["chat.fallback.action", "Open catalog search"],
        ["chat.fallback.metadata", "Browse metadata catalog"],
        ["chat.fallback.reason.unauthenticated", "Sign in to use AI chat"],
        [
          "chat.fallback.reason.unauthenticatedDescription",
          "Chat needs a session.",
        ],
        ["chat.fallback.login", "Go to demo login"],
      ]);
      return labels.get(key) ?? key;
    },
  }),
}));

describe("AiFallbackPanel (dual-path degradation)", () => {
  const TAKEOVER = "ai-fallback-takeover";
  const INTENT_Q = "intent=ai-fallback";

  it("prefills the user's query into the manual takeover link with intent", () => {
    render(<AiFallbackPanel query="weather data" />);
    const takeover = screen.getByTestId(TAKEOVER);
    expect(takeover.getAttribute("href")).toBe(
      `/catalog-search?q=weather+data&${INTENT_Q}`
    );
  });

  it("offers metadata catalog takeover with the same query and intent", () => {
    render(<AiFallbackPanel query="weather data" />);
    const metadata = screen.getByTestId("ai-fallback-metadata");
    expect(metadata.getAttribute("href")).toBe(
      `/metadata?q=weather+data&${INTENT_Q}`
    );
  });

  it("offers type-filter shortcuts carrying the same query and intent", () => {
    render(<AiFallbackPanel query="dict" />);
    expect(
      screen.getByTestId("ai-fallback-type-API").getAttribute("href")
    ).toBe(`/catalog-search?q=dict&type=API&${INTENT_Q}`);
    expect(
      screen.getByTestId("ai-fallback-type-Dataset").getAttribute("href")
    ).toBe(`/catalog-search?q=dict&type=Dataset&${INTENT_Q}`);
  });

  it("degrades gracefully with an empty query (bare catalog link)", () => {
    render(<AiFallbackPanel query="   " />);
    const takeover = screen.getByTestId(TAKEOVER);
    expect(takeover.getAttribute("href")).toBe(`/catalog-search?${INTENT_Q}`);
  });

  it("order NL fallback keeps the original question plus metalcraft pack and task", () => {
    const query = "昨天的訂單有幾筆？昨天訂單數量是多少？";
    render(<AiFallbackPanel query={query} />);
    const href = screen.getByTestId(TAKEOVER).getAttribute("href") ?? "";
    expect(href).toContain(`q=${encodeURIComponent(query)}`);
    expect(href).toContain("pack=metalcraft-studio");
    expect(href).toContain("task=daily-orders");
    expect(href).toContain(INTENT_Q);
    expect(href).not.toContain("q=orders");
  });

  it("infers industry facets from hallmark queries into takeover URLs", () => {
    render(<AiFallbackPanel query="查一下 Au750" />);
    const takeover = screen.getByTestId(TAKEOVER);
    const href = takeover.getAttribute("href") ?? "";
    expect(href).toContain(INTENT_Q);
    expect(href).toContain("standard=18K");
    expect(href).toContain("material=gold");
  });

  it("infers commerce facets into takeover URLs", () => {
    render(<AiFallbackPanel query="想找鍛造入門體驗" />);
    const href = screen.getByTestId(TAKEOVER).getAttribute("href") ?? "";
    expect(href).toContain("productType=experience");
  });

  it("does not show metalcraft hallmark or commerce shortcut chips", () => {
    render(<AiFallbackPanel query="Which datasets contain PII?" />);
    expect(screen.queryByTestId("ai-fallback-standard-925")).toBeNull();
    expect(screen.queryByTestId("ai-fallback-standard-18K")).toBeNull();
    expect(screen.queryByTestId("ai-fallback-commerce-auction")).toBeNull();
    expect(screen.queryByTestId("ai-fallback-commerce-physical")).toBeNull();
    expect(screen.queryByText("925")).toBeNull();
    expect(screen.queryByText("Auction")).toBeNull();
    expect(screen.queryByText("Physical")).toBeNull();
  });

  it("uses short action labels so long queries stay in the URL only", () => {
    render(
      <AiFallbackPanel query="Which datasets contain PII and what access do I need?" />
    );
    expect(screen.getByTestId("ai-fallback-takeover")).toHaveTextContent(
      "Open catalog search"
    );
    expect(screen.getByTestId("ai-fallback-metadata")).toHaveTextContent(
      "Browse metadata catalog"
    );
    expect(
      screen.getByTestId("ai-fallback-takeover").textContent ?? ""
    ).not.toContain("Which datasets");
  });

  it("offers a demo login CTA when the user is not signed in", () => {
    render(
      <AiFallbackPanel
        query="Which datasets contain PII and what access do I need?"
        reason="unauthenticated"
      />
    );
    const cta = screen.getByTestId("demo-login-chat-cta");
    expect(cta.getAttribute("href")).toBe("/login");
    expect(screen.getByText("Sign in to use AI chat")).toBeTruthy();
    expect(screen.queryByTestId("ai-fallback-type-API")).toBeNull();
  });
});
