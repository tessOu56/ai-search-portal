import { Link } from "react-router";

import { Button } from "~/components/ui/Button";
import {
  NX_EVENT_PORTAL_LIVE,
  PLINTH_AUCTIONS_LIVE,
  PLINTH_LOT_LIVE,
  VUE_MOTION_LAB_LIVE,
} from "~/shared/ecosystem-live";
import { useI18n } from "~/shared/i18n/context";

import { useWorkspaceSession } from "./WorkspaceSession";

const QUERIES = [
  {
    title: "overview.pii.title",
    desc: "overview.pii.desc",
    question: "home.composer.suggest.1",
    browseKeyword: "PII",
    browseBase: "/metadata",
  },
  {
    title: "overview.lineage.title",
    desc: "overview.lineage.desc",
    question: "home.composer.suggest.2",
    browseKeyword: "customer_profile",
    browseBase: "/metadata",
  },
  {
    title: "overview.orders.title",
    desc: "overview.orders.desc",
    question: "home.composer.suggest.3",
    browseKeyword: "orders",
    browseBase: "/catalog-search",
    browsePack: "metalcraft-studio",
  },
] as const;

/**
 * Overview — visitor map of business queries (auxiliary path, interface-roadmap).
 * Surface: product. LIVE deep links → nx / Plinth (T-2026-282).
 */
export function DashboardView() {
  const { t } = useI18n();
  const { rememberCurrentIfOverview } = useWorkspaceSession();

  return (
    <div className="flex flex-1 flex-col">
      <main className="flex-1">
        <section
          className="mx-auto w-full max-w-5xl px-space-16 py-section md:px-space-32"
          aria-labelledby="overview-title"
        >
          <p className="mb-space-8 text-type-12 font-medium tracking-wide text-muted-foreground">
            {t("overview.eyebrow")}
          </p>
          <h1
            id="overview-title"
            className="mb-space-8 font-display text-type-32 font-medium text-foreground lg:text-type-42"
          >
            {t("overview.title")}
          </h1>
          <p className="max-w-xl text-type-16 leading-body text-muted-foreground">
            {t("overview.desc")}
          </p>
        </section>

        <div className="mx-auto grid w-full max-w-5xl gap-space-16 px-space-16 pb-section md:px-space-32 lg:grid-cols-3">
          {QUERIES.map((item) => {
            const question = t(item.question);
            const browseParams = new URLSearchParams({ q: item.browseKeyword });
            if ("browsePack" in item && item.browsePack) {
              browseParams.set("pack", item.browsePack);
            }
            const browseTo = `${item.browseBase}?${browseParams.toString()}`;
            return (
              <section
                key={item.title}
                className="p-space-24 flex flex-col rounded-[var(--radius)] border border-border bg-card"
                aria-labelledby={item.title}
              >
                <h2
                  id={item.title}
                  className="mb-space-8 font-display text-type-26 font-medium text-foreground"
                >
                  {t(item.title)}
                </h2>
                <p className="mb-space-16 flex-1 text-type-14 leading-body text-muted-foreground">
                  {t(item.desc)}
                </p>
                <div className="flex flex-wrap gap-space-8">
                  <Button asChild size="md" variant="default">
                    <Link
                      to={`/?q=${encodeURIComponent(question)}`}
                      onClick={rememberCurrentIfOverview}
                    >
                      {t("overview.ask")}
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link to={browseTo}>{t("overview.browse")}</Link>
                  </Button>
                </div>
              </section>
            );
          })}
        </div>

        <section
          className="mx-auto w-full max-w-5xl px-space-16 pb-section md:px-space-32"
          aria-labelledby="overview-browse"
        >
          <h2
            id="overview-browse"
            className="mb-space-8 font-display text-type-32 font-medium text-foreground"
          >
            {t("overview.browse.title")}
          </h2>
          <p className="mb-space-16 max-w-xl text-type-16 leading-body text-muted-foreground">
            {t("overview.browse.desc")}
          </p>
          <div className="flex flex-wrap gap-space-8">
            <Button asChild variant="outline" size="sm">
              <Link to="/catalog-search">
                {t("home.section.browse.catalog")}
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/metadata">{t("home.section.browse.assets")}</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/dishes">{t("home.section.browse.dishes")}</Link>
            </Button>
          </div>
        </section>

        <section
          className="mx-auto w-full max-w-5xl px-space-16 pb-section md:px-space-32"
          aria-labelledby="overview-live"
        >
          <h2
            id="overview-live"
            className="mb-space-8 font-display text-type-26 font-medium text-foreground"
          >
            {t("overview.live.title")}
          </h2>
          <p className="mb-space-16 max-w-xl text-type-14 leading-body text-muted-foreground">
            {t("overview.live.desc")}
          </p>
          <div className="flex flex-wrap gap-space-8">
            <Button asChild variant="outline" size="sm">
              <a
                href={NX_EVENT_PORTAL_LIVE}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t("overview.live.events")}
              </a>
            </Button>
            <Button asChild variant="outline" size="sm">
              <a
                href={PLINTH_LOT_LIVE}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t("overview.live.plinthLot")}
              </a>
            </Button>
            <Button asChild variant="outline" size="sm">
              <a
                href={PLINTH_AUCTIONS_LIVE}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t("overview.live.plinthAuctions")}
              </a>
            </Button>
            <Button asChild variant="outline" size="sm">
              <a
                href={VUE_MOTION_LAB_LIVE}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t("overview.live.vueLab")}
              </a>
            </Button>
          </div>
          <p className="mt-space-16 max-w-xl text-type-14 leading-body text-muted-foreground">
            {t("overview.live.foodNote")}
          </p>
        </section>
      </main>
    </div>
  );
}
