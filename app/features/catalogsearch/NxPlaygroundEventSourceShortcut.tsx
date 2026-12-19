import { Button } from "~/components/ui/Button";
import { Panel } from "~/components/ui/Panel";
import { useI18n } from "~/shared/i18n/context";

import type { CatalogSearchViewModel } from "./catalog-search.types";

function formatNxPlaygroundFreshness(
  model: NonNullable<CatalogSearchViewModel["nxPlaygroundEventSource"]>,
  locale: string,
  t: (key: string, vars?: Record<string, string>) => string
): { label: string; value: string } {
  if (model.status !== "resolved") {
    return {
      label: t("catalog.nxPlayground.shortcut.freshness"),
      value: t("catalog.nxPlayground.shortcut.freshnessDemo"),
    };
  }
  const { collector } = model;
  if (collector.freshnessMode === "live_sync" && collector.lastSyncedAt) {
    return {
      label: t("catalog.nxPlayground.shortcut.lastSynced"),
      value: collector.lastSyncedAt.slice(0, 10),
    };
  }
  const snapshotDate =
    collector.snapshotReferenceAt?.slice(0, 10) ??
    model.provenance.mirrorIndexedAt.slice(0, 10);
  return {
    label: t("catalog.nxPlayground.shortcut.freshness"),
    value:
      locale === "zh-TW"
        ? t("catalog.nxPlayground.shortcut.freshnessDemoZh", {
            date: snapshotDate,
          })
        : t("catalog.nxPlayground.shortcut.freshnessDemoEn", {
            date: snapshotDate,
          }),
  };
}

export function NxPlaygroundEventSourceShortcut({
  model,
}: {
  model: CatalogSearchViewModel;
}) {
  const { t, locale } = useI18n();
  const nx = model.nxPlaygroundEventSource;
  if (!nx) return null;

  const title =
    nx.status === "resolved"
      ? locale === "zh-TW"
        ? nx.collector.displayNameZh
        : nx.collector.displayNameEn
      : nx.collectorId;

  const freshness = formatNxPlaygroundFreshness(nx, locale, t);
  const officialLabel =
    nx.status === "resolved" && nx.officialLink.kind === "exhibition"
      ? locale === "zh-TW"
        ? t("catalog.nxPlayground.shortcut.openOfficialExhibitionZh")
        : t("catalog.nxPlayground.shortcut.openOfficialExhibitionEn")
      : locale === "zh-TW"
        ? t("catalog.nxPlayground.shortcut.openOfficialVenueZh")
        : t("catalog.nxPlayground.shortcut.openOfficialVenueEn");

  return (
    <Panel
      data-testid="nx-playground-event-source-shortcut"
      className="space-y-space-12"
    >
      <h2 className="text-type-16 font-semibold text-foreground">
        {t("catalog.nxPlayground.shortcut.title")}
      </h2>
      <p className="text-type-14 text-muted-foreground">
        {nx.status === "resolved"
          ? t("catalog.nxPlayground.shortcut.resolvedLead")
          : t("catalog.nxPlayground.shortcut.unknownLead", {
              collectorId: nx.collectorId,
            })}
      </p>
      <dl className="gap-space-12 grid sm:grid-cols-2">
        <div>
          <dt className="text-type-12 font-medium text-muted-foreground">
            {t("catalog.nxPlayground.shortcut.collector")}
          </dt>
          <dd className="text-type-14 font-medium">{title}</dd>
        </div>
        <div>
          <dt className="text-type-12 font-medium text-muted-foreground">
            {t("catalog.nxPlayground.shortcut.sourceApp")}
          </dt>
          <dd className="font-mono text-type-14">{nx.provenance.sourceApp}</dd>
        </div>
        {nx.status === "resolved" ? (
          <>
            <div className="sm:col-span-2">
              <dt className="text-type-12 font-medium text-muted-foreground">
                {t("catalog.nxPlayground.shortcut.dataOrigin")}
              </dt>
              <dd className="text-type-14">{nx.collector.dataOrigin}</dd>
            </div>
            <div>
              <dt className="text-type-12 font-medium text-muted-foreground">
                {t("catalog.nxPlayground.shortcut.refresh")}
              </dt>
              <dd className="text-type-14">{nx.collector.refreshSchedule}</dd>
            </div>
            <div>
              <dt
                className="text-type-12 font-medium text-muted-foreground"
                data-testid="nx-playground-freshness-label"
              >
                {freshness.label}
              </dt>
              <dd
                className="text-type-14"
                data-testid="nx-playground-freshness-value"
              >
                {freshness.value}
              </dd>
            </div>
          </>
        ) : (
          <div className="sm:col-span-2">
            <dt className="text-type-12 font-medium text-muted-foreground">
              {t("catalog.nxPlayground.shortcut.cadenceNote")}
            </dt>
            <dd className="text-type-14">{nx.provenance.updateCadenceNote}</dd>
          </div>
        )}
      </dl>
      <div className="flex flex-wrap gap-space-8">
        {nx.status === "resolved" ? (
          <Button
            asChild
            size="sm"
            data-testid="nx-playground-official-page-link"
          >
            <a
              href={nx.officialLink.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              {officialLabel}
            </a>
          </Button>
        ) : null}
        <Button asChild size="sm" data-testid="nx-playground-back-event-portal">
          <a href={nx.eventPortalUrl} target="_blank" rel="noopener noreferrer">
            {t("catalog.nxPlayground.shortcut.backToPortal")}
          </a>
        </Button>
      </div>
    </Panel>
  );
}
