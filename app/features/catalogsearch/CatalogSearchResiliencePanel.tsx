import { Link } from "react-router";

import { Button } from "~/components/ui/Button";
import { Callout } from "~/components/ui/Callout";
import { useI18n } from "~/shared/i18n/context";
import { buildCatalogSearchUrl } from "~/shared/navigation";
import { buildCrossPageContractAttrs } from "~/shared/navigation/cross-page-contract";

import type { CatalogSearchViewModel } from "./catalog-search.types";
import type { CatalogSearchExecutionState } from "./catalog-search-execution";

type CatalogSearchResiliencePanelProps = {
  model: CatalogSearchViewModel;
  execution: CatalogSearchExecutionState;
};

export function CatalogSearchResiliencePanel({
  model,
  execution,
}: CatalogSearchResiliencePanelProps) {
  const { t } = useI18n();
  const retryHref = buildCatalogSearchUrl({
    q: model.query || undefined,
    type: model.activeType,
    pack: model.packId,
    task: model.journeyTask,
    audience: model.portalAudience,
    intent: model.intent,
    material: model.activeMaterial,
    standard: model.activeStandard,
    productType: model.activeProductType,
    auctionEligible: model.activeAuctionEligible,
    scope: model.scopePublic ? "public" : undefined,
  });
  const catalogFallbackHref = retryHref;

  const contract = buildCrossPageContractAttrs({
    packId: model.packId,
    purpose: "catalog-search",
    resultState: execution.kind,
  });

  return (
    <Callout
      tone="warning"
      role="alert"
      data-testid="catalog-search-resilience-panel"
      {...contract}
    >
      <p className="font-medium text-foreground">
        {execution.kind === "timeout"
          ? t("catalog.execution.timeout.title")
          : t("catalog.execution.error.title")}
      </p>
      <p className="mt-space-4 text-type-14 text-muted-foreground">
        {t("catalog.execution.preserveContext", {
          pack: model.packId ?? "—",
          task: model.journeyTask ?? "—",
          query: model.query || "—",
        })}
      </p>
      <div className="mt-space-12 flex flex-wrap gap-space-8">
        <Button asChild size="sm" data-testid="catalog-search-retry">
          <Link to={retryHref}>{t("catalog.execution.retry")}</Link>
        </Button>
        <Button
          asChild
          size="sm"
          variant="outline"
          data-testid="catalog-search-continue"
        >
          <Link to={catalogFallbackHref}>
            {t("catalog.execution.continueInCatalog")}
          </Link>
        </Button>
      </div>
    </Callout>
  );
}
