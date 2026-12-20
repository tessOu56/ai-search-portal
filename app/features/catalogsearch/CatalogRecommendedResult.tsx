import { Link } from "react-router";

import { useI18n } from "~/shared/i18n/context";
import { buildMetadataDetailHrefFromCatalog } from "~/shared/navigation";

import type {
  CatalogApiRow,
  CatalogSearchViewModel,
} from "./catalog-search.types";

const DAILY_ORDERS_TASK = "daily-orders";
const DAILY_ORDERS_AGGREGATE_ID = "agg-daily-orders-summary";

function dailyOrdersDemoHref(model: CatalogSearchViewModel): string {
  return buildMetadataDetailHrefFromCatalog(DAILY_ORDERS_AGGREGATE_ID, {
    q: model.query,
    pack: model.packId ?? "metalcraft-studio",
    task: DAILY_ORDERS_TASK,
  });
}

type Translate = (key: string) => string;

function accessLine(
  model: CatalogSearchViewModel,
  row: CatalogApiRow,
  t: Translate
): string {
  if (
    model.journeyTask === DAILY_ORDERS_TASK &&
    row.id === DAILY_ORDERS_AGGREGATE_ID
  ) {
    return t("catalog.recommend.access.daily");
  }
  if (!row.classification || row.classification === "public") {
    return t("catalog.recommend.access.public");
  }
  return t("catalog.recommend.access.restricted");
}

function queryMatchesRow(query: string, row: CatalogApiRow): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const hay = `${row.id} ${row.name} ${row.description}`.toLowerCase();
  if (hay.includes(q)) return true;
  return /訂單|order|daily|每日/.test(q);
}

/** Daily-orders aggregate shown because the journey is pinned, not because the query hit. */
export function isFixedDailyOrdersDemo(
  model: CatalogSearchViewModel,
  row: CatalogApiRow | null
): boolean {
  if (model.journeyTask !== DAILY_ORDERS_TASK) return false;
  if (!model.query.trim()) return false;
  if (!row) return true;
  if (row.id !== DAILY_ORDERS_AGGREGATE_ID) return false;
  return !queryMatchesRow(model.query, row);
}

export function pickCatalogRecommendedRow(
  model: CatalogSearchViewModel
): CatalogApiRow | null {
  const rows = model.results.filter((row) => row.source !== "knowledge");
  if (model.journeyTask === DAILY_ORDERS_TASK) {
    const aggregate = rows.find((row) => row.id === DAILY_ORDERS_AGGREGATE_ID);
    if (aggregate) return aggregate;
  }
  if (model.portalAudience === "external-partners") {
    const partner = rows.find((row) =>
      row.detailHref?.includes("api-orders-status-public")
    );
    if (partner) return partner;
  }
  return rows[0] ?? null;
}

function sideCopy(
  model: CatalogSearchViewModel,
  row: CatalogApiRow | null,
  fixedDemo: boolean,
  t: Translate
): string {
  if (fixedDemo) return t("catalog.recommend.fixedDemoHint");
  if (
    model.journeyTask === DAILY_ORDERS_TASK &&
    row?.id === DAILY_ORDERS_AGGREGATE_ID
  ) {
    return t("home.featured.desc");
  }
  return row?.description ?? "";
}

function SampleAside({
  samples,
  t,
}: {
  samples: NonNullable<CatalogApiRow["samplePreview"]>;
  t: Translate;
}) {
  return (
    <div
      className="bg-muted/40 rounded-[var(--radius)] border border-border p-space-16"
      data-testid="catalog-recommended-sample"
    >
      <p className="text-type-12 font-medium text-muted-foreground">
        {t("catalog.recommend.sampleTitle")}
      </p>
      <ul className="mt-space-8 space-y-space-8">
        {samples.map((sample) => (
          <li
            key={sample.label}
            className="flex items-baseline justify-between gap-space-8 text-type-14"
          >
            <span className="font-mono text-muted-foreground">
              {sample.label}
            </span>
            <span className="text-foreground">
              {sample.paidOrderCount}{" "}
              <span className="text-type-12 text-muted-foreground">
                {t("metadata.aggregate.syntheticBadge")}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function RecommendedPlate({
  model,
  row,
  fixedDemo,
  href,
  t,
}: {
  model: CatalogSearchViewModel;
  row: CatalogApiRow | null;
  fixedDemo: boolean;
  href: string | undefined;
  t: Translate;
}) {
  const samples = fixedDemo ? [] : (row?.samplePreview ?? []);
  return (
    <article
      className="rounded-[var(--radius)] border border-border bg-card p-space-16 lg:p-space-32"
      data-testid="catalog-recommended-result"
      data-demo-task={fixedDemo ? DAILY_ORDERS_TASK : undefined}
    >
      <div className="grid gap-space-32 lg:grid-cols-[minmax(0,1fr)_minmax(12rem,16rem)] lg:items-start">
        <div className="min-w-0 space-y-space-16">
          <p className="text-type-12 font-medium tracking-wide text-muted-foreground">
            {fixedDemo
              ? t("catalog.recommend.kicker.fixedDemo")
              : t("catalog.recommend.kicker")}
          </p>
          <h2 className="break-words font-display text-type-22 font-medium text-foreground lg:text-type-32">
            {row?.name ?? t("home.featured.title")}
          </h2>
          <p className="text-type-14 text-foreground">
            {row
              ? accessLine(model, row, t)
              : t("catalog.recommend.access.daily")}
          </p>
          {href ? (
            <p className="text-type-14 font-medium text-primary">
              {t("catalog.recommend.open")}
            </p>
          ) : null}
        </div>
        {samples.length > 0 ? (
          <SampleAside samples={samples} t={t} />
        ) : (
          <p className="text-type-14 text-muted-foreground">
            {sideCopy(model, row, fixedDemo, t)}
          </p>
        )}
      </div>
    </article>
  );
}

/**
 * First trusted catalog hit as a clickable plate: name first, then what you can see.
 * Surface: product / data.
 */
export function CatalogRecommendedResult({
  model,
}: {
  model: CatalogSearchViewModel;
}) {
  const { t } = useI18n();
  const row = pickCatalogRecommendedRow(model);
  const fixedDemo = isFixedDailyOrdersDemo(model, row);
  if (!row && !fixedDemo) return null;

  const href = fixedDemo
    ? (row?.detailHref ?? dailyOrdersDemoHref(model))
    : (row?.detailHref ?? row?.shopHref);
  const body = (
    <RecommendedPlate
      model={model}
      row={row}
      fixedDemo={fixedDemo}
      href={href}
      t={t}
    />
  );

  if (!href) return body;
  if (row?.shopHref && !row.detailHref && !fixedDemo) {
    return (
      <a href={row.shopHref} rel="noopener noreferrer" className="block">
        {body}
      </a>
    );
  }
  return (
    <Link to={href} className="block no-underline">
      {body}
    </Link>
  );
}
