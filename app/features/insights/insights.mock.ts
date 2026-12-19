export interface InsightDatum {
  label: string;
  value: number;
}

export type ChartType = "bar" | "line" | "pie";

/**
 * Phase 1 mock 聚合資料。
 * Phase 2 改由 loader 聚合 catalog 真實資料（見 docs/DATA-VIZ-PLAN.md）。
 */
export const catalogDistribution: InsightDatum[] = [
  { label: "Dishes", value: 42 },
  { label: "Recipes", value: 67 },
  { label: "Ingredients", value: 128 },
  { label: "Vendors", value: 23 },
  { label: "Metadata", value: 55 },
];

export const searchTrend: InsightDatum[] = [
  { label: "2026-01", value: 320 },
  { label: "2026-02", value: 410 },
  { label: "2026-03", value: 380 },
  { label: "2026-04", value: 520 },
  { label: "2026-05", value: 610 },
  { label: "2026-06", value: 690 },
];

/** Brand ramp only — no rainbow fills. Values are CSS variables so light/dark stay aligned. */
export const chartColors = [
  "var(--primary)",
  "color-mix(in srgb, var(--primary) 72%, var(--background))",
  "color-mix(in srgb, var(--primary) 48%, var(--foreground))",
  "var(--accent-strong, var(--primary))",
  "color-mix(in srgb, var(--foreground) 28%, var(--background))",
];
