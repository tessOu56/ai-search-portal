import { Link } from "react-router";

import { Button } from "~/components/ui/Button";
import { useI18n } from "~/shared/i18n/context";

export type HomeWorkbenchAsset = {
  id: string;
  name: string;
  href: string;
  classification?: string;
};

export type HomeWorkbenchProps = {
  pendingCount: number;
  suggestedAssets: HomeWorkbenchAsset[];
};

const TOUR_STEPS = [
  {
    key: "home.tour.step1",
    href: "/catalog-search?q=orders&type=API",
  },
  {
    key: "home.tour.step2",
    href: "/metadata/api-orders?pack=enterprise-mau",
  },
  {
    key: "home.tour.step3",
    href: "/metadata/tbl-customers?purpose=analytics&role=analyst",
  },
] as const;

/**
 * Ask empty-state workbench: pending requests + suggested assets + 30-second tour.
 * Editorial headline stays in HomeLanding; this is the job strip.
 */
export function HomeWorkbench({
  pendingCount,
  suggestedAssets,
}: HomeWorkbenchProps) {
  const { t } = useI18n();

  return (
    <aside
      className="border-border/80 bg-background/70 w-full max-w-xl rounded-2xl border p-space-16"
      data-testid="home-workbench"
      aria-label={t("home.workbench.title")}
    >
      <div className="mb-space-16 flex flex-wrap gap-space-8">
        <Button asChild variant="outline" size="sm">
          <Link to="/login" data-testid="home-cta-demo">
            {t("home.cta.demo")}
          </Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link to="/catalog-search" data-testid="home-cta-catalog">
            {t("home.cta.catalog")}
          </Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link to={TOUR_STEPS[0].href} data-testid="home-cta-tour">
            {t("home.cta.tour")}
          </Link>
        </Button>
      </div>

      <p className="mb-space-8 text-type-12 font-medium uppercase tracking-wide text-muted-foreground">
        {t("home.workbench.title")}
      </p>
      <p className="mb-space-8 text-type-14 text-foreground">
        {t("home.workbench.pending", { count: String(pendingCount) })}{" "}
        <Link
          to="/my-apis?sessionRole=requester"
          className="text-primary hover:underline"
        >
          {t("nav.my-requests")}
        </Link>
      </p>
      {suggestedAssets.length > 0 ? (
        <div>
          <p className="mb-space-8 text-type-12 text-muted-foreground">
            {t("home.workbench.suggested")}
          </p>
          <ul className="space-y-space-8">
            {suggestedAssets.map((asset) => (
              <li key={asset.id}>
                <Link
                  to={asset.href}
                  className="text-type-14 text-primary hover:underline"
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
        <ol className="space-y-space-4 text-type-12">
          {TOUR_STEPS.map((step, index) => (
            <li key={step.key} className="flex items-baseline gap-space-8">
              <span className="font-mono text-muted-foreground">
                {index + 1}.
              </span>
              <Link
                to={step.href}
                className="text-primary hover:underline"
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
