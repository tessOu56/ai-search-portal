import { Link } from "react-router";

import { Button } from "~/components/ui/Button";
import { useI18n } from "~/shared/i18n/context";
import { buildCatalogSearchUrl } from "~/shared/navigation";
import { dailyOrdersSearchQuery } from "~/shared/utils/daily-orders-query";

export type HomeWorkbenchAsset = {
  id: string;
  name: string;
  href: string;
  classification?: string;
};

export type HomePendingKind = "mine" | "queue" | "none";

export type HomeWorkbenchProps = {
  pendingCount: number;
  pendingKind?: HomePendingKind;
  suggestedAssets: HomeWorkbenchAsset[];
};

const METALCRAFT_PACK = "metalcraft-studio";

function tourSteps(query: string) {
  const catQ = encodeURIComponent(query);
  return [
    {
      key: "home.tour.step1",
      href: `/metadata/api-orders-status-public?pack=${METALCRAFT_PACK}&catQ=${catQ}&catPack=${METALCRAFT_PACK}&catTask=daily-orders`,
    },
    {
      key: "home.tour.step2",
      href: `/metadata/agg-daily-orders-summary?pack=${METALCRAFT_PACK}&catQ=${catQ}&catPack=${METALCRAFT_PACK}&catTask=daily-orders`,
    },
    {
      key: "home.tour.step3",
      href: `/metadata/api-orders-status-public?pack=${METALCRAFT_PACK}&catQ=${catQ}&catPack=${METALCRAFT_PACK}&catTask=daily-orders`,
    },
  ] as const;
}

/**
 * Ask empty-state workbench: pending requests + suggested assets + 30-second tour.
 * One primary CTA (tour) and one secondary (browse catalog).
 */
export function HomeWorkbench({
  pendingCount,
  pendingKind = "none",
  suggestedAssets,
}: HomeWorkbenchProps) {
  const { t, locale } = useI18n();
  const dailyOrdersQuery = dailyOrdersSearchQuery(locale);
  const pendingLabel =
    pendingKind === "queue"
      ? t("home.workbench.reviewQueue", { count: String(pendingCount) })
      : t("home.workbench.pending", { count: String(pendingCount) });
  const pendingHref =
    pendingKind === "queue"
      ? "/access-requests/review?sessionRole=owner"
      : "/my-apis?sessionRole=requester";
  const pendingLinkLabel =
    pendingKind === "queue" ? t("nav.access-review") : t("nav.my-requests");

  return (
    <aside
      className="w-full rounded-[var(--radius)] border border-border bg-card p-space-32"
      data-testid="home-workbench"
      aria-label={t("home.workbench.title")}
    >
      <div className="mb-space-16 flex flex-wrap gap-space-8">
        <Button asChild size="sm">
          <Link
            to={buildCatalogSearchUrl({
              q: dailyOrdersQuery,
              pack: METALCRAFT_PACK,
              task: "daily-orders",
            })}
            data-testid="home-cta-tour"
          >
            {t("home.cta.tour")}
          </Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link
            to={buildCatalogSearchUrl({ pack: METALCRAFT_PACK })}
            data-testid="home-cta-catalog"
          >
            {t("home.cta.catalog")}
          </Link>
        </Button>
      </div>

      <p className="mb-space-8 text-type-12 font-medium uppercase tracking-wide text-muted-foreground">
        {t("home.workbench.title")}
      </p>
      {pendingKind !== "none" ? (
        <p
          className="mb-space-8 text-type-14 text-foreground"
          data-testid="home-pending-count"
        >
          {pendingLabel}{" "}
          <Link
            to={pendingHref}
            className="text-primary underline underline-offset-4"
          >
            {pendingLinkLabel}
          </Link>
        </p>
      ) : null}
      {suggestedAssets.length > 0 ? (
        <div>
          <p className="mb-space-8 text-type-12 text-muted-foreground">
            {t("home.workbench.suggested")}
          </p>
          <ul className="divide-y divide-border">
            {suggestedAssets.map((asset) => (
              <li key={asset.id} className="py-space-8">
                <Link
                  to={asset.href}
                  className="text-type-14 font-medium text-foreground underline-offset-4 hover:underline"
                  data-testid="home-workbench-asset"
                >
                  {asset.name}
                </Link>
                {asset.classification ? (
                  <span className="ml-space-8 text-type-12 text-muted-foreground">
                    {asset.classification}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="border-border/50 mt-space-16 border-t pt-space-16">
        <p className="mb-space-8 text-type-12 font-medium text-muted-foreground">
          {t("home.tour.title")}
        </p>
        <p className="mb-space-8 text-type-12 text-muted-foreground">
          {t("home.tour.desc")}
        </p>
        <ol className="space-y-space-8 text-type-12">
          {tourSteps(dailyOrdersQuery).map((step, index) => (
            <li key={step.key} className="flex items-center gap-space-8">
              <span className="font-mono text-muted-foreground">
                {index + 1}.
              </span>
              <Link
                to={step.href}
                className="inline-flex min-h-6 min-w-[theme(spacing.6)] items-center py-space-4 text-primary underline underline-offset-4"
                data-testid={`home-tour-step-${index + 1}`}
              >
                {t(step.key)}
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </aside>
  );
}
