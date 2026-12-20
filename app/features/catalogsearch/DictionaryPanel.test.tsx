import { render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import type { DictionaryModel } from "./dictionary.server";
import { DictionaryPanel } from "./DictionaryPanel";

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
  useNavigation: () => ({ state: "idle", location: undefined }),
}));

vi.mock("~/shared/i18n/context", () => ({
  useI18n: () => ({
    t: (key: string, vars?: Record<string, string>) => {
      if (!vars) return key;
      return Object.entries(vars).reduce(
        (value, [name, replacement]) =>
          value.replaceAll(`{${name}}`, replacement),
        key
      );
    },
  }),
}));

const MODEL: DictionaryModel = {
  phase: "placeholder",
  query: "orders",
  total: 2,
  totalUnfiltered: 10000,
  virtual: false,
  results: [
    {
      id: "dict-1",
      name: "orders/list-1",
      description: "Mock api #1",
      itemType: "API",
      source: "catalog",
    },
    {
      id: "dict-3",
      name: "orders_list_v3",
      description: "Mock dataset #3",
      itemType: "Dataset",
      source: "catalog",
    },
  ],
};

describe("DictionaryPanel", () => {
  it("shows each row type as an outline badge", () => {
    render(<DictionaryPanel model={MODEL} />);

    const table = screen.getByRole("table", { name: "dictionary.results" });
    const apiRow = within(table)
      .getByText("orders/list-1")
      .closest("[role=row]");
    const datasetRow = within(table)
      .getByText("orders_list_v3")
      .closest("[role=row]");
    expect(apiRow).toBeTruthy();
    expect(datasetRow).toBeTruthy();
    expect(within(apiRow as HTMLElement).getByText("API").className).toMatch(
      /text-foreground/
    );
    expect(
      within(datasetRow as HTMLElement).getByText("Dataset").className
    ).toMatch(/text-foreground/);
    expect(screen.getByTestId("naive-scroll")).toBeTruthy();
    expect(screen.getByTestId("dictionary-count")).toHaveTextContent(
      "dictionary.rows"
    );
  });

  it("shows the empty state when no dictionary rows match", () => {
    render(
      <DictionaryPanel
        model={{
          ...MODEL,
          query: "zzzz",
          total: 0,
          results: [],
        }}
      />
    );
    expect(screen.getByText("dictionary.empty")).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });
});
