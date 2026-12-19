import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import type { CatalogSearchViewModel } from "./catalog-search.types";
import { NxPlaygroundEventSourceShortcut } from "./NxPlaygroundEventSourceShortcut";
import { PlinthProductDataSourceShortcut } from "./PlinthProductDataSourceShortcut";

let mockLocale: "zh-TW" | "en" = "zh-TW";

vi.mock("~/shared/i18n/context", () => ({
  useI18n: () => ({
    locale: mockLocale,
    t: (key: string, vars?: Record<string, string>) => {
      const map = new Map<string, string>([
        [
          "catalog.nxPlayground.shortcut.title",
          "Exhibition collector provenance",
        ],
        ["catalog.nxPlayground.shortcut.resolvedLead", "resolved"],
        ["catalog.nxPlayground.shortcut.collector", "Collector"],
        ["catalog.nxPlayground.shortcut.sourceApp", "Source app"],
        ["catalog.nxPlayground.shortcut.dataOrigin", "Data origin"],
        ["catalog.nxPlayground.shortcut.refresh", "Refresh schedule"],
        ["catalog.nxPlayground.shortcut.freshness", "Data freshness"],
        [
          "catalog.nxPlayground.shortcut.freshnessDemoZh",
          `示範資料快照（${vars?.date ?? ""}，非即時同步）`,
        ],
        [
          "catalog.nxPlayground.shortcut.freshnessDemoEn",
          `Demo data snapshot (${vars?.date ?? ""}, no live sync)`,
        ],
        [
          "catalog.nxPlayground.shortcut.openOfficialExhibitionZh",
          "前往官方展頁",
        ],
        ["catalog.nxPlayground.shortcut.backToPortal", "Back to event portal"],
        ["catalog.plinth.shortcut.title", "Plinth data source"],
        ["catalog.plinth.shortcut.lead", "lead"],
        ["catalog.plinth.shortcut.productId", "Product ID"],
        ["catalog.plinth.shortcut.productName", "Product name"],
        ["catalog.plinth.shortcut.mirrorIndexed", "Data freshness"],
        [
          "catalog.plinth.shortcut.freshnessDemoZh",
          `示範資料快照（${vars?.date ?? ""}，非即時同步）`,
        ],
        [
          "catalog.plinth.shortcut.freshnessDemoEn",
          `Demo data snapshot (${vars?.date ?? ""}, no live sync)`,
        ],
        ["catalog.plinth.shortcut.cadence", "Cadence"],
        ["catalog.plinth.shortcut.cadenceValue", "cadence"],
        ["catalog.plinth.shortcut.provenance", "Provenance"],
        [
          "catalog.plinth.shortcut.provenanceValue",
          `Snapshot: ${vars?.path ?? ""}`,
        ],
        ["catalog.plinth.shortcut.backPlinthZh", "Back to Plinth"],
      ]);
      return map.get(key) ?? key;
    },
  }),
}));

vi.mock("~/components/ui/Button", () => ({
  Button: ({
    asChild,
    children,
    ...props
  }: {
    asChild?: boolean;
    children: ReactNode;
  }) =>
    asChild ? (
      <span {...props}>{children}</span>
    ) : (
      <button type="button" {...props}>
        {children}
      </button>
    ),
}));

vi.mock("~/components/ui/Panel", () => ({
  Panel: ({ children, ...props }: { children: ReactNode }) => (
    <section {...props}>{children}</section>
  ),
}));

const nxResolvedModel = {
  nxPlaygroundEventSource: {
    status: "resolved" as const,
    collector: {
      id: "nact-tokyo",
      displayNameEn: "The National Art Center, Tokyo",
      displayNameZh: "國立新美術館",
      dataOrigin: "demo",
      refreshSchedule: "Daily",
      eventPortalPath: "/zh-TW/events?collector=nact-tokyo",
      officialVenueUrl: "https://www.nact.jp/",
      allowedOfficialHosts: ["www.nact.jp", "nact.jp"],
      freshnessMode: "demo_snapshot" as const,
      snapshotReferenceAt: "2026-12-18T06:00:00.000Z",
    },
    eventPortalUrl:
      "https://event.example/zh-TW/events/event_ext_nact_shojo_manga",
    officialLink: {
      href: "https://www.nact.jp/exhibition_special/2026/shojomanga/",
      kind: "exhibition" as const,
    },
    provenance: {
      sourceApp: "nx-playground-event-portal" as const,
      mirrorIndexedAt: "2026-12-18T09:00:00.000Z",
      updateCadenceNote: "demo",
    },
  },
} satisfies Pick<CatalogSearchViewModel, "nxPlaygroundEventSource">;

describe("NxPlaygroundEventSourceShortcut demo snapshot labeling", () => {
  it("labels freshness as demo snapshot without live sync wording", () => {
    mockLocale = "zh-TW";
    render(
      <NxPlaygroundEventSourceShortcut
        model={nxResolvedModel as CatalogSearchViewModel}
      />
    );
    const value = screen.getByTestId("nx-playground-freshness-value");
    expect(value.textContent).toContain("示範資料快照");
    expect(value.textContent).toContain("非即時同步");
    expect(value.textContent).not.toMatch(/最後索引|Last indexed/i);
    expect(
      screen.getByTestId("nx-playground-official-page-link")
    ).toHaveTextContent("前往官方展頁");
  });
});

describe("PlinthProductDataSourceShortcut demo snapshot labeling", () => {
  it("labels mirror date as demo snapshot", () => {
    mockLocale = "zh-TW";
    render(
      <PlinthProductDataSourceShortcut
        model={
          {
            results: [{ name: "Demo product" }],
            plinthProductDeepLink: {
              productId: "prod-phy-18",
              status: "resolved",
              storefrontWorksUrl: "https://store.example/works/prod-phy-18",
            },
            plinthMirrorProvenance: {
              sourcePath: "content/vendor/foo.json",
              metalcraftCommitSha: null,
              snapshotGeneratedAt: "2026-12-16T12:00:00.000Z",
              indexedAt: "2026-12-19T00:41:15.064Z",
            },
          } as CatalogSearchViewModel
        }
      />
    );
    const value = screen.getByTestId("plinth-freshness-value");
    expect(value.textContent).toContain("示範資料快照");
    expect(value.textContent).toContain("2026-12-19");
    expect(value.textContent).toContain("非即時同步");
  });
});
