import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import {
  buildDetailGenUiDocument,
  GenUiRenderer,
} from "~/components/shared/genui";
import { listMetadataAssets } from "~/services/metadata.server";

import { MetadataSearchPanel } from "./MetadataSearchPanel";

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
  Form: ({
    children,
    ...props
  }: {
    children: ReactNode;
    method?: string;
    action?: string;
    className?: string;
  }) => <form {...props}>{children}</form>,
  useNavigation: () => ({ state: "idle", location: undefined }),
}));

describe("metadata catalog", () => {
  it("listMetadataAssets returns paginated results", () => {
    const result = listMetadataAssets({});
    expect(result.data.length).toBeGreaterThan(0);
    expect(result.pagination.total).toBeGreaterThan(0);
  });

  it("MetadataSearchPanel renders results", () => {
    const result = listMetadataAssets({ q: "customer" });
    render(
      <MetadataSearchPanel
        model={{
          query: "customer",
          activePackId: "metalcraft-studio",
          packs: [
            {
              id: "metalcraft-studio",
              name: "Enterprise analytics",
              description: "MAU demo pack",
              defaultLocale: "en",
            },
          ],
          results: result.data,
          pagination: result.pagination,
        }}
      />
    );
    expect(
      screen.getByRole("heading", {
        name: /metadata\.page\.title|data assets/i,
      })
    ).toBeTruthy();
    expect(screen.getByText(/customer_profile/i)).toBeTruthy();
    expect(screen.getAllByText("PII").length).toBeGreaterThan(0);
    expect(screen.queryByText(/\?material=/)).toBeNull();
  });

  it("MetadataSearchPanel shows a glossary definition and related assets", () => {
    render(
      <MetadataSearchPanel
        model={{
          query: "孤品",
          activePackId: "metalcraft-studio",
          packs: [
            {
              id: "metalcraft-studio",
              name: "Enterprise analytics",
              description: "MAU demo pack",
              defaultLocale: "en",
            },
          ],
          results: [],
          knowledgeHits: [
            {
              id: "term-one-off",
              kind: "glossary",
              title: "孤品 (One-off piece)",
              text: "A unique, non-reproducible piece.",
              tags: ["glossary"],
              refs: ["tbl-product"],
              facets: {
                materials: [],
                techniques: [],
                regions: [],
                classification: "auction",
                locale: "zh-TW",
                standards: [],
                productTypes: [],
                auctionEligible: false,
              },
              relatedAssets: [
                {
                  id: "tbl-product",
                  name: "dim_product",
                  href: "/metadata/tbl-product?pack=metalcraft-studio",
                },
              ],
            },
          ],
          pagination: { page: 1, pageSize: 5, total: 0, totalPages: 0 },
        }}
      />
    );
    expect(screen.getByText("A unique, non-reproducible piece.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "dim_product" })).toBeTruthy();
  });

  it("GenUiRenderer renders lineage graph node", () => {
    const doc = buildDetailGenUiDocument({
      name: "test",
      fqn: "analytics.public.test",
      owner: "owner@example.com",
      classification: "PII",
      tags: ["PII"],
      columns: [{ name: "email", dataType: "varchar", sensitive: true }],
      maskFields: ["email"],
      lineageNodes: [
        { id: "a", label: "A", type: "table" },
        { id: "b", label: "B", type: "table" },
      ],
      lineageEdges: [{ source: "a", target: "b" }],
    });
    render(<GenUiRenderer document={doc} />);
    expect(screen.getByText(/Lineage|metadata\.lineage\.title/i)).toBeTruthy();
    expect(
      screen.getAllByText(/Masked by policy|metadata\.columns\.masked/i).length
    ).toBeGreaterThan(0);
  });
});
