import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import type { CatalogSearchViewModel } from "./catalog-search.types";
import { CatalogRecommendedResult } from "./CatalogRecommendedResult";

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
}));

vi.mock("~/shared/i18n/context", () => ({
  useI18n: () => ({
    t: (key: string) => key,
  }),
}));

const API_NAME = "GET /api/v2/orders/status";
const API_HREF = "/metadata/api-orders-status?pack=metalcraft-studio";
const PLATE = "catalog-recommended-result";
const AGGREGATE_ID = "agg-daily-orders-summary";
const DAILY_ORDERS_TASK = "daily-orders";
const AGGREGATE_NAME = "每日訂單摘要";
const AGGREGATE_HREF =
  "/metadata/agg-daily-orders-summary?pack=metalcraft-studio";
const SAMPLE_LABEL = "2026-01-01";

function model(
  partial: Partial<CatalogSearchViewModel>
): CatalogSearchViewModel {
  return {
    phase: "hybrid",
    query: "orders",
    filters: [],
    results: [],
    pagination: { page: 1, pageSize: 5, total: 0, totalPages: 1 },
    ...partial,
  };
}

describe("CatalogRecommendedResult", () => {
  it("renders nothing when there is no trusted row", () => {
    const { container } = render(
      <CatalogRecommendedResult model={model({ results: [] })} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("keeps a long API name readable and links to the asset", () => {
    render(
      <CatalogRecommendedResult
        model={model({
          results: [
            {
              id: "api-orders-status",
              name: API_NAME,
              description: "Order status API",
              itemType: "API",
              source: "metadata",
              detailHref: API_HREF,
              classification: "public",
            },
          ],
        })}
      />
    );

    const plate = screen.getByTestId(PLATE);
    expect(plate).toHaveTextContent(API_NAME);
    expect(screen.getByRole("heading", { name: API_NAME }).className).toMatch(
      /break-words/
    );
    expect(screen.getByRole("link")).toHaveAttribute("href", API_HREF);
    expect(plate).toHaveTextContent("catalog.recommend.access.public");
  });

  it("shows synthetic samples for the daily-orders aggregate", () => {
    render(
      <CatalogRecommendedResult
        model={model({
          journeyTask: DAILY_ORDERS_TASK,
          query: "每日訂單",
          results: [
            {
              id: AGGREGATE_ID,
              name: AGGREGATE_NAME,
              description: "rollup",
              itemType: "Dashboard",
              source: "metadata",
              detailHref: AGGREGATE_HREF,
              samplePreview: [{ label: SAMPLE_LABEL, paidOrderCount: 12 }],
            },
          ],
        })}
      />
    );

    expect(screen.getByTestId("catalog-recommended-sample")).toHaveTextContent(
      SAMPLE_LABEL
    );
    expect(screen.getByTestId(PLATE)).not.toHaveAttribute("data-demo-task");
  });

  it("labels a pinned daily-orders plate when the query did not hit", () => {
    render(
      <CatalogRecommendedResult
        model={model({
          journeyTask: DAILY_ORDERS_TASK,
          query: "zzzz-not-a-hit",
          results: [
            {
              id: AGGREGATE_ID,
              name: AGGREGATE_NAME,
              description: "rollup",
              itemType: "Dashboard",
              source: "metadata",
              detailHref: AGGREGATE_HREF,
              samplePreview: [{ label: SAMPLE_LABEL, paidOrderCount: 12 }],
            },
          ],
        })}
      />
    );

    const plate = screen.getByTestId(PLATE);
    expect(plate).toHaveAttribute("data-demo-task", DAILY_ORDERS_TASK);
    expect(plate).toHaveTextContent("catalog.recommend.kicker.fixedDemo");
    expect(plate).toHaveTextContent("catalog.recommend.fixedDemoHint");
    expect(screen.queryByTestId("catalog-recommended-sample")).toBeNull();
  });

  it("still labels the pinned daily-orders plate when the search returned no rows", () => {
    render(
      <CatalogRecommendedResult
        model={model({
          journeyTask: DAILY_ORDERS_TASK,
          query: "lunar_invoice_shadow_742",
          results: [],
        })}
      />
    );

    const plate = screen.getByTestId(PLATE);
    expect(plate).toHaveAttribute("data-demo-task", DAILY_ORDERS_TASK);
    expect(plate).toHaveTextContent("catalog.recommend.kicker.fixedDemo");
    expect(plate).toHaveTextContent("catalog.recommend.fixedDemoHint");
    expect(plate.closest("a")).toHaveAttribute(
      "href",
      `/metadata/agg-daily-orders-summary?pack=metalcraft-studio&catQ=lunar_invoice_shadow_742&catPack=metalcraft-studio&catTask=${DAILY_ORDERS_TASK}`
    );
  });

  it("skips knowledge rows when picking the recommended plate", () => {
    render(
      <CatalogRecommendedResult
        model={model({
          results: [
            {
              id: "term-one-off",
              name: "孤品",
              description: "glossary",
              itemType: "Knowledge",
              source: "knowledge",
            },
            {
              id: "tbl-product",
              name: "dim_product",
              description: "product dimension",
              itemType: "Table",
              source: "metadata",
              detailHref: "/metadata/tbl-product?pack=metalcraft-studio",
            },
          ],
        })}
      />
    );

    expect(screen.getByTestId(PLATE)).toHaveTextContent("dim_product");
    expect(screen.getByTestId(PLATE)).not.toHaveTextContent("孤品");
  });
});
