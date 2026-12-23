import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { WorkspaceFooter } from "./WorkspaceFooter";

const location = vi.hoisted(() => ({
  pathname: "/catalog-search",
  search: "?q=pii",
}));

const rootData = vi.hoisted(() => ({
  locale: "en",
  version: "1.0.0",
  demoLoginEnabled: false as boolean,
  sessionAuthRole: null as "requester" | "reviewer" | "admin" | null,
  commitSha: undefined as string | undefined,
  deploySurface: undefined as "test" | "production" | undefined,
}));

vi.mock("react-router", () => ({
  Link: ({ to, children, ...props }: { to: string; children: ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  Form: ({
    children,
    ...props
  }: {
    children: ReactNode;
    method?: string;
    action?: string;
  }) => <form {...props}>{children}</form>,
  useRouteLoaderData: () => rootData,
  useLocation: () => location,
}));

vi.mock("~/components/theme/ThemeSwitcher", () => ({
  ThemeSwitcher: () => <div>Theme</div>,
}));

vi.mock("~/components/ui/Select", () => ({
  Select: ({
    name,
    defaultValue,
    options,
    "aria-label": ariaLabel,
  }: {
    name?: string;
    defaultValue?: string;
    options: Array<{ value: string; label: string }>;
    "aria-label"?: string;
  }) => (
    <select name={name} defaultValue={defaultValue} aria-label={ariaLabel}>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  ),
}));

vi.mock("~/shared/i18n/context", () => ({
  useI18n: () => ({
    t: (key: string, vars?: Record<string, string>) => {
      const labels = new Map<string, string>([
        ["footer.copyright", `© ${vars?.year ?? "2026"} AI Search Portal`],
        ["footer.version", `v${vars?.version ?? "1.0.0"}`],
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
        ["footer.demo_login", "Demo login"],
        ["footer.build_identity", "{sha} · {surface}"],
        ["footer.surface.test", "test"],
        ["footer.surface.production", "production"],
        ["login.logout", "Log out"],
        ["login.current", "Current role: {role}"],
        ["login.role.requester", "Requester"],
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

describe("WorkspaceFooter", () => {
  it("keeps language switch on the current overview page", () => {
    render(<WorkspaceFooter />);
    const next = document.querySelector(
      'input[name="next"]'
    ) as HTMLInputElement | null;
    expect(next?.value).toBe("/catalog-search?q=pii");
    expect(screen.getByLabelText(/Language/)).toBeTruthy();
  });

  it("makes Demo data a real link to the on-page explanation", () => {
    render(<WorkspaceFooter />);
    const link = screen.getByTestId("footer-demo-data");
    expect(link.getAttribute("href")).toBe("/#demo-data");
    expect(screen.queryByText("Demo roles")).toBeNull();
  });

  it("shows a demo login link when the flag is on and no session exists", () => {
    rootData.demoLoginEnabled = true;
    rootData.sessionAuthRole = null;
    render(<WorkspaceFooter />);
    const link = screen.getByTestId("demo-login-link");
    expect(link.getAttribute("href")).toBe(
      "/login?next=%2Fcatalog-search%3Fq%3Dpii"
    );
    rootData.demoLoginEnabled = false;
  });

  it("shows logout when a demo session is active", () => {
    rootData.demoLoginEnabled = true;
    rootData.sessionAuthRole = "requester";
    render(<WorkspaceFooter />);
    expect(screen.getByTestId("demo-logout")).toBeTruthy();
    expect(screen.queryByTestId("demo-login-link")).toBeNull();
    rootData.demoLoginEnabled = false;
    rootData.sessionAuthRole = null;
  });

  it("shows the build SHA and test/production surface", () => {
    render(<WorkspaceFooter />);
    const identity = screen.getByTestId("build-identity");
    // Local Vitest bakes `dev`; GitHub Actions bake GITHUB_SHA (short hex).
    expect(identity.textContent).toMatch(
      /^(dev|[0-9a-f]{7,40}) · (test|production)$/
    );
  });

  it("uses the root loader SHA when Vite baked dev", () => {
    rootData.commitSha = "abcdef1234567890";
    rootData.deploySurface = "test";
    render(<WorkspaceFooter />);
    expect(screen.getByTestId("build-identity").textContent).toBe(
      "abcdef1 · test"
    );
    rootData.commitSha = undefined;
    rootData.deploySurface = undefined;
  });
});
