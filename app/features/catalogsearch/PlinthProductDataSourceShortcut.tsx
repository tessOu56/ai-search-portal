import { Button } from "~/components/ui/Button";
import { Panel } from "~/components/ui/Panel";
import { useI18n } from "~/shared/i18n/context";

import type { CatalogSearchViewModel } from "./catalog-search.types";

function formatPlinthMirrorFreshness(
  provenance: CatalogSearchViewModel["plinthMirrorProvenance"],
  locale: string,
  t: (key: string, vars?: Record<string, string>) => string
): string {
  const indexedAt = provenance?.indexedAt;
  const snapshotDate = indexedAt ? indexedAt.slice(0, 10) : "—";
  if (locale === "zh-TW") {
    return t("catalog.plinth.shortcut.freshnessDemoZh", { date: snapshotDate });
  }
  return t("catalog.plinth.shortcut.freshnessDemoEn", { date: snapshotDate });
}

export function PlinthProductDataSourceShortcut({
  model,
}: {
  model: CatalogSearchViewModel;
}) {
  const { t, locale } = useI18n();
  const deepLink = model.plinthProductDeepLink;
  if (deepLink?.status !== "resolved") return null;
  const row = model.results[0];
  const provenance = model.plinthMirrorProvenance;
  const freshnessValue = formatPlinthMirrorFreshness(provenance, locale, t);

  return (
    <Panel
      data-testid="plinth-product-datasource-shortcut"
      className="space-y-space-16"
    >
      <h2 className="text-type-16 font-semibold text-foreground">
        {t("catalog.plinth.shortcut.title")}
      </h2>
      <p className="text-type-14 text-muted-foreground">
        {t("catalog.plinth.shortcut.lead")}
      </p>
      <dl className="grid gap-space-16 sm:grid-cols-2">
        <div>
          <dt className="text-type-12 font-medium text-muted-foreground">
            {t("catalog.plinth.shortcut.productId")}
          </dt>
          <dd className="font-mono text-type-14">{deepLink.productId}</dd>
        </div>
        <div>
          <dt className="text-type-12 font-medium text-muted-foreground">
            {t("catalog.plinth.shortcut.productName")}
          </dt>
          <dd className="text-type-14">{row?.name ?? deepLink.productId}</dd>
        </div>
        <div>
          <dt
            className="text-type-12 font-medium text-muted-foreground"
            data-testid="plinth-freshness-label"
          >
            {t("catalog.plinth.shortcut.mirrorIndexed")}
          </dt>
          <dd className="text-type-14" data-testid="plinth-freshness-value">
            {freshnessValue}
          </dd>
        </div>
        <div>
          <dt className="text-type-12 font-medium text-muted-foreground">
            {t("catalog.plinth.shortcut.cadence")}
          </dt>
          <dd className="text-type-14">
            {t("catalog.plinth.shortcut.cadenceValue")}
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-type-12 font-medium text-muted-foreground">
            {t("catalog.plinth.shortcut.provenance")}
          </dt>
          <dd className="text-type-14">
            {provenance?.sourcePath
              ? t("catalog.plinth.shortcut.provenanceValue", {
                  path: provenance.sourcePath,
                })
              : t("catalog.plinth.mirror.authorityNote")}
          </dd>
        </div>
      </dl>
      {deepLink.storefrontWorksUrl ? (
        <Button asChild size="sm" data-testid="plinth-shortcut-back-plinth">
          <a
            href={deepLink.storefrontWorksUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {locale === "zh-TW"
              ? t("catalog.plinth.shortcut.backPlinthZh")
              : t("catalog.plinth.shortcut.backPlinthEn")}
          </a>
        </Button>
      ) : null}
    </Panel>
  );
}
