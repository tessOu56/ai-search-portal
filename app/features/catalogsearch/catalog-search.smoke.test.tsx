import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { getCatalogSearchPlaceholder } from "./catalog-search.server";
import { CatalogSearchPanel } from "./CatalogSearchPanel";

vi.mock("react-router", () => ({
  useLocation: () => ({ pathname: "/catalog-search", search: "" }),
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
  useNavigation: () => ({ state: "idle", location: undefined }),
}));

vi.mock("~/shared/i18n/context", () => ({
  useI18n: () => ({
    t: (key: string) => {
      const labels = new Map([
        ["catalog-search.page.title", "Catalog search"],
        ["catalog.search.aria", "Catalog search query"],
        ["catalog.search.submit", "Search"],
        ["nav.metadata", "Data assets"],
        ["nav.catalog-dictionary", "Dictionary"],
      ]);
      return labels.get(key) ?? key;
    },
  }),
}));

describe("catalog-search shell", () => {
  it("getCatalogSearchPlaceholder returns filters and mock rows", () => {
    const model = getCatalogSearchPlaceholder("");
    expect(model.phase).toBe("placeholder");
    expect(model.filters.length).toBeGreaterThan(0);
    expect(model.results.length).toBeGreaterThan(0);
    expect(model.pagination.total).toBeGreaterThan(0);
  });

  it("filters by type query param", () => {
    const model = getCatalogSearchPlaceholder("", { type: "Dataset" });
    expect(model.results.every((r) => r.itemType === "Dataset")).toBe(true);
  });

  it("CatalogSearchPanel renders search and results", () => {
    const model = getCatalogSearchPlaceholder("dictionary");
    render(<CatalogSearchPanel model={model} />);
    expect(
      screen.getByRole("heading", { name: /catalog search/i })
    ).toBeTruthy();
    expect(
      screen.getByRole("textbox", { name: /catalog search/i })
    ).toBeTruthy();
    expect(screen.getAllByText(/dictionary\/search/i).length).toBeGreaterThan(
      0
    );
    expect(screen.getByTestId("catalog-recommended-result")).toBeTruthy();
    expect(screen.queryByText(/\?material=/)).toBeNull();
  });
});
