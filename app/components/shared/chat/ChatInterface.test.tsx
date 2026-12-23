import { act, render, screen, waitFor } from "@testing-library/react";
import { type ReactNode, StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ChatInterface } from "./ChatInterface";

const routeLoaderData = vi.hoisted(() => ({
  demoLoginEnabled: true,
  sessionAuthRole: "requester" as "requester" | "reviewer" | "admin" | null,
}));

vi.mock("react-router", () => ({
  Link: ({ to, children, ...props }: { to: string; children: ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useLocation: () => ({ pathname: "/", search: "" }),
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
  useRouteLoaderData: () => routeLoaderData,
}));

vi.mock("~/shared/i18n/context", () => ({
  useI18n: () => ({
    locale: "en",
    t: (key: string) => key,
  }),
}));

class FakeEventSource {
  static openCount = 0;
  static instances: FakeEventSource[] = [];
  url: string;
  onerror: ((ev: Event) => void) | null = null;
  closed = false;
  private listeners = new Map<string, Set<(ev: MessageEvent) => void>>();

  constructor(url: string) {
    this.url = url;
    FakeEventSource.openCount += 1;
    FakeEventSource.instances.push(this);
  }

  addEventListener(type: string, listener: (ev: MessageEvent) => void) {
    const set = this.listeners.get(type) ?? new Set();
    set.add(listener);
    this.listeners.set(type, set);
  }

  close() {
    this.closed = true;
  }

  emit(type: string, data: string) {
    const event = { data } as MessageEvent<string>;
    for (const listener of this.listeners.get(type) ?? []) {
      listener(event);
    }
  }
}

const PII_QUERY = "Which datasets contain PII?";

function openStream() {
  const stream = FakeEventSource.instances.find((instance) => !instance.closed);
  expect(stream).toBeDefined();
  return stream as FakeEventSource;
}

const originalFetch = globalThis.fetch;

function mockSessionOk() {
  globalThis.fetch = vi.fn().mockResolvedValue({
    status: 200,
    ok: true,
  }) as unknown as typeof fetch;
}

function mockSessionUnauthenticated() {
  globalThis.fetch = vi.fn().mockResolvedValue({
    status: 401,
    ok: false,
  }) as unknown as typeof fetch;
}

function mockSessionUnavailable() {
  globalThis.fetch = vi.fn().mockResolvedValue({
    status: 503,
    ok: false,
  }) as unknown as typeof fetch;
}

describe("ChatInterface pendingQuery", () => {
  const OriginalEventSource = globalThis.EventSource;

  beforeEach(() => {
    FakeEventSource.openCount = 0;
    FakeEventSource.instances = [];
    Element.prototype.scrollIntoView = vi.fn();
    globalThis.EventSource = FakeEventSource as unknown as typeof EventSource;
    mockSessionOk();
  });

  afterEach(() => {
    globalThis.EventSource = OriginalEventSource;
    globalThis.fetch = originalFetch;
  });

  it("submits the same pendingQuery only once under StrictMode", async () => {
    const onConsumed = vi.fn();
    render(
      <StrictMode>
        <ChatInterface
          pendingQuery={PII_QUERY}
          onPendingQueryConsumed={onConsumed}
        />
      </StrictMode>
    );

    await waitFor(() => {
      expect(screen.getAllByText(PII_QUERY).length).toBe(1);
    });
    // Final mount may open one live stream; closed strict-remount streams do not count as duplicate UX
    const openStreams = FakeEventSource.instances.filter((s) => !s.closed);
    expect(openStreams.length).toBeLessThanOrEqual(1);
    expect(screen.getAllByText(PII_QUERY).length).toBe(1);
    expect(screen.getByTestId("user-turn")).toHaveTextContent(PII_QUERY);
  });

  it("does not open a stream for a blank pendingQuery", () => {
    render(<ChatInterface pendingQuery="   " />);
    expect(FakeEventSource.instances).toHaveLength(0);
  });
});

describe("ChatInterface SSE lifecycle", () => {
  const OriginalEventSource = globalThis.EventSource;

  beforeEach(() => {
    FakeEventSource.openCount = 0;
    FakeEventSource.instances = [];
    Element.prototype.scrollIntoView = vi.fn();
    globalThis.EventSource = FakeEventSource as unknown as typeof EventSource;
    routeLoaderData.demoLoginEnabled = true;
    routeLoaderData.sessionAuthRole = "requester";
    mockSessionOk();
  });

  afterEach(() => {
    globalThis.EventSource = OriginalEventSource;
    globalThis.fetch = originalFetch;
  });

  it("renders streamed summary, tokens, and next actions", async () => {
    const onAgentModeChange = vi.fn();
    render(
      <ChatInterface
        pendingQuery={PII_QUERY}
        onAgentModeChange={onAgentModeChange}
      />
    );

    await waitFor(() => {
      expect(
        FakeEventSource.instances.some((instance) => !instance.closed)
      ).toBe(true);
    });
    const stream = openStream();
    expect(stream.url).toContain("/api/chat?q=");
    expect(stream.url).toContain("locale=en");

    act(() => {
      stream.emit(
        "meta",
        JSON.stringify({
          query: PII_QUERY,
          summary: "PII datasets need HITL approval",
          confidence: 0.91,
          agentMode: "offline_fixture",
        })
      );
      stream.emit("token", "customer_profile is classified PII.");
      stream.emit(
        "final",
        JSON.stringify({
          sources: [
            {
              title: "customer_profile",
              url: "/metadata/tbl-customer-profile",
            },
          ],
          nextSteps: ["Request access"],
          nextActions: [
            {
              label: "Open the asset",
              href: "/metadata/tbl-customer-profile?purpose=marketing&role=analyst",
            },
          ],
        })
      );
      stream.emit("done", "done");
    });

    await waitFor(() => {
      expect(
        screen.getByText("customer_profile is classified PII.")
      ).toBeInTheDocument();
    });
    expect(
      screen.getAllByText("PII datasets need HITL approval").length
    ).toBeGreaterThan(0);
    expect(onAgentModeChange).toHaveBeenCalledWith("offline_fixture");
    expect(screen.getByTestId("chat-next-action")).toHaveAttribute(
      "href",
      "/metadata/tbl-customer-profile?purpose=marketing&role=analyst"
    );
  });

  it("surfaces a connection error without leaving the stream open", async () => {
    render(<ChatInterface pendingQuery="orders lineage" />);
    await waitFor(() => {
      expect(
        FakeEventSource.instances.some((instance) => !instance.closed)
      ).toBe(true);
    });
    const stream = openStream();
    act(() => {
      stream.onerror?.(new Event("error"));
    });
    await waitFor(() => {
      expect(screen.getByText("chat.error.connection")).toBeInTheDocument();
    });
    expect(stream.closed).toBe(true);
  });

  it("surfaces a parse error when meta payload is invalid JSON", async () => {
    render(<ChatInterface pendingQuery="broken stream" />);
    await waitFor(() => {
      expect(
        FakeEventSource.instances.some((instance) => !instance.closed)
      ).toBe(true);
    });
    act(() => {
      openStream().emit("meta", "{not-json");
    });
    await waitFor(() => {
      expect(screen.getByText("chat.error.parse")).toBeInTheDocument();
    });
  });

  it("shows a sign-in prompt instead of connection lost on 401", async () => {
    mockSessionUnauthenticated();
    render(<ChatInterface pendingQuery="Which datasets contain PII?" />);
    await waitFor(() => {
      expect(screen.getByTestId("chat-login-required")).toBeInTheDocument();
    });
    expect(screen.getByTestId("ai-fallback-panel")).toBeInTheDocument();
    expect(screen.getByTestId("demo-login-chat-cta")).toBeInTheDocument();
    expect(screen.queryByText("chat.error.connection")).toBeNull();
    expect(FakeEventSource.instances).toHaveLength(0);
  });

  it("asks a guest to sign in before opening a stream", () => {
    routeLoaderData.sessionAuthRole = null;
    render(<ChatInterface pendingQuery="昨天有幾筆訂單？" />);
    expect(screen.getByTestId("user-turn")).toHaveTextContent(
      "昨天有幾筆訂單？"
    );
    expect(screen.getByTestId("chat-login-required")).toBeInTheDocument();
    expect(screen.queryByText("chat.error.connection")).toBeNull();
    expect(FakeEventSource.instances).toHaveLength(0);
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it("separates an unavailable chat service from a dropped connection", async () => {
    mockSessionUnavailable();
    render(<ChatInterface pendingQuery="昨天有幾筆訂單？" />);
    await waitFor(() => {
      expect(screen.getByTestId("chat-ai-unavailable")).toBeInTheDocument();
    });
    expect(screen.getByTestId("ai-fallback-takeover")).toBeInTheDocument();
    expect(
      screen.getByTestId("chat-composer-ai-unavailable")
    ).toBeInTheDocument();
    expect(screen.getByTestId("chat-composer-catalog-search")).toHaveAttribute(
      "href",
      expect.stringContaining("/catalog-search?")
    );
    expect(screen.getByTestId("chat-composer-catalog-search")).toHaveAttribute(
      "href",
      expect.stringContaining("intent=ai-fallback")
    );
    expect(screen.queryByText("chat.error.connection")).toBeNull();
    expect(screen.queryByTestId("chat-login-required")).toBeNull();
    expect(FakeEventSource.instances).toHaveLength(0);
  });
});
