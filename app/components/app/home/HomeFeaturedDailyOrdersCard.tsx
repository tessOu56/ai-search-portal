import { Link } from "react-router";

import { Button } from "~/components/ui/Button";
import { StatusChip } from "~/components/ui/StatusChip";
import { useI18n } from "~/shared/i18n/context";

const FEATURED_HREF =
  "/metadata/agg-daily-orders-summary?pack=metalcraft-studio&catQ=%E6%AF%8F%E6%97%A5%E8%A8%82%E5%96%AE&catPack=metalcraft-studio&catTask=daily-orders";

/**
 * Clickable catalog plate for the daily-orders aggregate.
 * Surface: marketing.
 */
export function HomeFeaturedDailyOrdersCard() {
  const { t } = useI18n();
  return (
    <article
      className="p-space-24 flex flex-col rounded-[var(--radius)] border border-border bg-card shadow-sm"
      data-testid="home-featured-daily-orders"
    >
      <div className="space-y-space-12">
        <p className="text-type-12 font-medium tracking-wide text-muted-foreground">
          {t("home.featured.kicker")}
        </p>
        <h2 className="font-display text-type-32 font-medium text-foreground">
          {t("home.featured.title")}
        </h2>
        <p className="text-type-14 text-muted-foreground">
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
          <li>
            <StatusChip status="warning">
              {t("home.featured.noLive")}
            </StatusChip>
          </li>
        </ul>
      </div>
      <div className="mt-space-24">
        <Button asChild>
          <Link
            to={FEATURED_HREF}
            data-testid="home-featured-daily-orders-link"
          >
            {t("home.featured.open")}
          </Link>
        </Button>
      </div>
    </article>
  );
}
