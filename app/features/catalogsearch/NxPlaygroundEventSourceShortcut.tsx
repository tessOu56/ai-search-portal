import { Button } from "~/components/ui/Button";
import { Panel } from "~/components/ui/Panel";
import { useI18n } from "~/shared/i18n/context";

import type { CatalogSearchViewModel } from "./catalog-search.types";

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
              <dt className="text-type-12 font-medium text-muted-foreground">
                {t("catalog.nxPlayground.shortcut.lastIndexed")}
              </dt>
              <dd className="font-mono text-type-14">
                {nx.collector.lastIndexedAt.slice(0, 10)}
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
      <Button asChild size="sm" data-testid="nx-playground-back-event-portal">
        <a href={nx.eventPortalUrl} target="_blank" rel="noopener noreferrer">
          {t("catalog.nxPlayground.shortcut.backToPortal")}
        </a>
      </Button>
    </Panel>
  );
}
