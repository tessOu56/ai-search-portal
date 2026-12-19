import { Link } from "react-router";

import { Button } from "~/components/ui/Button";
import { StatusChip } from "~/components/ui/StatusChip";
import { useI18n } from "~/shared/i18n/context";

import type {
  CatalogApiRow,
  CatalogSearchViewModel,
} from "./catalog-search.types";

function recommendReasonKey(model: CatalogSearchViewModel): string {
  if (model.portalAudience === "external-partners") {
    return "catalog.recommend.why.partner";
  }
  if (model.journeyTask === "daily-orders") {
    return "catalog.recommend.why.daily";
  }
  return "catalog.recommend.why.match";
}

function accessKey(row: CatalogApiRow): string {
  if (!row.classification || row.classification === "public") {
    return "catalog.recommend.access.public";
  }
  return "catalog.recommend.access.restricted";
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
 * First trusted catalog hit: what it is, whether you can view it, why it is here.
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
  return (
    <article
      className="rounded-[var(--radius)] border border-border bg-card p-space-16"
      data-testid="catalog-recommended-result"
    >
      <p className="text-type-12 font-medium tracking-wide text-muted-foreground">
        {t("catalog.recommend.kicker")}
      </p>
      <div className="mt-space-8 flex flex-wrap items-baseline gap-space-8">
        <h2 className="text-type-24 font-display font-medium text-foreground">
          {row.name}
        </h2>
        {row.classification ? (
          <StatusChip
            status={row.classification === "public" ? "neutral" : "warning"}
          >
            {row.classification}
          </StatusChip>
        ) : null}
      </div>
      <dl className="mt-space-12 gap-space-12 grid md:grid-cols-3">
        <div>
          <dt className="text-type-12 font-medium text-muted-foreground">
            {t("catalog.recommend.what")}
          </dt>
          <dd className="text-type-14 text-foreground">
            {model.journeyTask === "daily-orders" &&
            row.id === "agg-daily-orders-summary"
              ? t("home.featured.desc")
              : row.description}
          </dd>
        </div>
        <div>
          <dt className="text-type-12 font-medium text-muted-foreground">
            {t("catalog.recommend.access")}
          </dt>
          <dd className="text-type-14 text-foreground">{t(accessKey(row))}</dd>
        </div>
        <div>
          <dt className="text-type-12 font-medium text-muted-foreground">
            {t("catalog.recommend.why")}
          </dt>
          <dd className="text-type-14 text-foreground">
            {t(recommendReasonKey(model))}
          </dd>
        </div>
      </dl>
      {href ? (
        <div className="mt-space-16">
          {row.shopHref && !row.detailHref ? (
            <Button asChild size="sm">
              <a href={row.shopHref} rel="noopener noreferrer">
                {t("catalog.recommend.open")}
              </a>
            </Button>
          ) : (
            <Button asChild size="sm">
              <Link to={href}>{t("catalog.recommend.open")}</Link>
            </Button>
          )}
        </div>
      ) : null}
    </article>
  );
}
