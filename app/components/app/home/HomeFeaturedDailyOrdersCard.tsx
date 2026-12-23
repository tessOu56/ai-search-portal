import { Link } from "react-router";

import { StatusChip } from "~/components/ui/StatusChip";
import { useI18n } from "~/shared/i18n/context";
import { buildMetadataDetailHrefFromCatalog } from "~/shared/navigation";
import { dailyOrdersSearchQuery } from "~/shared/utils/daily-orders-query";

/**
 * Clickable catalog plate for the daily-orders aggregate.
 * Surface: marketing.
 */
export function HomeFeaturedDailyOrdersCard() {
  const { t, locale } = useI18n();
  const featuredHref = buildMetadataDetailHrefFromCatalog(
    "agg-daily-orders-summary",
    {
      q: dailyOrdersSearchQuery(locale),
      pack: "metalcraft-studio",
      task: "daily-orders",
    }
  );
  return (
    <article
      className="flex h-full flex-col rounded-[var(--radius)] border border-border bg-card p-space-32"
      data-testid="home-featured-daily-orders"
    >
      <div className="space-y-space-16">
        <p className="text-type-12 font-medium tracking-wide text-muted-foreground">
          {t("home.featured.kicker")}
        </p>
        <h2 className="font-display text-type-32 font-medium text-foreground">
          {t("home.featured.title")}
        </h2>
        <p className="text-type-14 leading-body text-muted-foreground">
          {t("home.featured.desc")}
        </p>
        <ul className="flex flex-wrap gap-space-8">
          <li>
            <StatusChip status="neutral">{t("home.featured.noPii")}</StatusChip>
          </li>
          <li>
            <StatusChip status="info">
              {t("home.featured.synthetic")}
            </StatusChip>
          </li>
        </ul>
      </div>
      <Link
        to={featuredHref}
        data-testid="home-featured-daily-orders-link"
        className="mt-space-32 inline-flex min-h-11 items-center text-type-14 font-medium text-foreground underline underline-offset-4"
      >
        {t("home.featured.open")}
      </Link>
    </article>
  );
}
