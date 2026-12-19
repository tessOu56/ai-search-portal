import { Link } from "react-router";

import { useI18n } from "~/shared/i18n/context";

import type {
  CatalogApiRow,
  CatalogSearchViewModel,
} from "./catalog-search.types";

function accessLine(
  model: CatalogSearchViewModel,
  row: CatalogApiRow,
  t: (key: string) => string
): string {
  if (
    model.journeyTask === "daily-orders" &&
    row.id === "agg-daily-orders-summary"
  ) {
    return t("catalog.recommend.access.daily");
  }
  if (!row.classification || row.classification === "public") {
    return t("catalog.recommend.access.public");
  }
  return t("catalog.recommend.access.restricted");
}

export function pickCatalogRecommendedRow(
  model: CatalogSearchViewModel
): CatalogApiRow | null {
  const rows = model.results.filter((row) => row.source !== "knowledge");
  if (model.journeyTask === "daily-orders") {
    const aggregate = rows.find((row) => row.id === "agg-daily-orders-summary");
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
  if (!row) return null;
  const href = row.detailHref ?? row.shopHref;
  const samples = row.samplePreview ?? [];
  const body = (
    <article
      className="p-space-24 rounded-[var(--radius)] border border-border bg-card"
      data-testid="catalog-recommended-result"
    >
      <div className="gap-space-24 grid md:grid-cols-[minmax(0,1fr)_minmax(12rem,16rem)] md:items-start">
        <div className="space-y-space-12 min-w-0">
          <p className="text-type-12 font-medium tracking-wide text-muted-foreground">
            {t("catalog.recommend.kicker")}
          </p>
          <h2 className="font-display text-type-32 font-medium text-foreground">
            {row.name}
          </h2>
          <p className="text-type-14 text-foreground">
            {accessLine(model, row, t)}
          </p>
          {href ? (
            <p className="text-type-14 font-medium text-primary">
              {t("catalog.recommend.open")}
            </p>
          ) : null}
        </div>
        {samples.length > 0 ? (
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
        ) : (
          <p className="text-type-14 text-muted-foreground">
            {model.journeyTask === "daily-orders" &&
            row.id === "agg-daily-orders-summary"
              ? t("home.featured.desc")
              : row.description}
          </p>
        )}
      </div>
    </article>
  );

  if (!href) return body;
  if (row.shopHref && !row.detailHref) {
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
