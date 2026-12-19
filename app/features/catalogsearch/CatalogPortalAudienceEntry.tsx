import { Link } from "react-router";

import { Button } from "~/components/ui/Button";
import { Panel } from "~/components/ui/Panel";
import { useI18n } from "~/shared/i18n/context";
import { buildCatalogSearchUrl } from "~/shared/navigation";

import type { PortalAudienceHighlights } from "./catalog-portal-audience.server";
import type { CatalogSearchViewModel } from "./catalog-search.types";

type CatalogPortalAudienceEntryProps = {
  model: CatalogSearchViewModel;
  highlights: PortalAudienceHighlights;
};

function audienceTabHref(
  model: CatalogSearchViewModel,
  audience: "internal-ops" | "external-partners"
) {
  return buildCatalogSearchUrl({
    q: model.query || undefined,
    type: model.activeType,
    pack: model.packId,
    task: model.journeyTask,
    audience,
    intent: model.intent,
  });
}

export function CatalogPortalAudienceEntry({
  model,
  highlights,
}: CatalogPortalAudienceEntryProps) {
  const { t, locale } = useI18n();
  const active = highlights.audience;

  return (
    <Panel
      data-testid="catalog-portal-audience-entry"
      className="space-y-space-16"
    >
      <div className="flex flex-wrap gap-space-8" role="tablist">
        <Button
          asChild
          size="sm"
          variant={active === "internal-ops" ? "default" : "outline"}
        >
          <Link
            to={audienceTabHref(model, "internal-ops")}
            role="tab"
            aria-selected={active === "internal-ops"}
            data-testid="catalog-audience-internal-ops"
          >
            {t("catalog.audience.internalOps.tab")}
          </Link>
        </Button>
        <Button
          asChild
          size="sm"
          variant={active === "external-partners" ? "default" : "outline"}
        >
          <Link
            to={audienceTabHref(model, "external-partners")}
            role="tab"
            aria-selected={active === "external-partners"}
            data-testid="catalog-audience-external-partners"
          >
            {t("catalog.audience.externalPartners.tab")}
          </Link>
        </Button>
      </div>

      {active === "internal-ops" ? (
        <div
          className="space-y-space-12"
          data-testid="catalog-audience-internal-panel"
        >
          <p className="text-type-14 text-muted-foreground">
            {t("catalog.audience.internalOps.lead")}
          </p>
          <ul className="pl-space-20 list-disc space-y-space-8 text-type-14">
            <li>
              <Link
                to={highlights.aggregateHref}
                className="text-primary underline underline-offset-4"
                data-testid="catalog-audience-agg-daily-orders"
              >
                {t("catalog.audience.internalOps.aggregateLink")}
              </Link>
              {highlights.aggregateProfile ? (
                <span className="text-muted-foreground">
                  {" "}
                  — {highlights.aggregateProfile.updateFrequency}
                </span>
              ) : null}
            </li>
            <li>
              <Link
                to={highlights.lineageHref}
                className="text-primary underline underline-offset-4"
              >
                {t("catalog.audience.internalOps.lineage")}
              </Link>
            </li>
            <li>
              <Link
                to={highlights.accessRequestsHref}
                className="text-primary underline underline-offset-4"
                data-testid="catalog-audience-access-requests"
              >
                {t("catalog.audience.internalOps.accessRequests")}
              </Link>
            </li>
            <li>
              <Link
                to={highlights.demoSignInHref}
                className="text-primary underline underline-offset-4"
                data-testid="catalog-audience-demo-sign-in"
              >
                {t("catalog.audience.internalOps.demoSignIn")}
              </Link>
            </li>
          </ul>
        </div>
      ) : (
        <div
          className="space-y-space-12"
          data-testid="catalog-audience-external-panel"
        >
          <p className="text-type-14 text-muted-foreground">
            {t("catalog.audience.externalPartners.lead")}
          </p>
          {highlights.publicApiProfile ? (
            <dl className="gap-space-12 grid sm:grid-cols-2">
              <div>
                <dt className="text-type-12 font-medium text-muted-foreground">
                  {t("catalog.audience.externalPartners.apiVersion")}
                </dt>
                <dd className="font-mono text-type-14">
                  {highlights.publicApiProfile.apiVersion}
                </dd>
              </div>
              <div>
                <dt className="text-type-12 font-medium text-muted-foreground">
                  {t("catalog.audience.externalPartners.endpoint")}
                </dt>
                <dd className="font-mono text-type-14">
                  {highlights.publicApiProfile.httpMethod}{" "}
                  {highlights.publicApiProfile.path}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-type-12 font-medium text-muted-foreground">
                  {t("catalog.audience.externalPartners.auth")}
                </dt>
                <dd className="text-type-14">
                  {highlights.publicApiProfile.authModel}
                </dd>
              </div>
            </dl>
          ) : null}
          <div>
            <p className="text-type-12 font-medium text-muted-foreground">
              {t("catalog.audience.externalPartners.sample")}
            </p>
            <pre
              className="bg-muted/40 p-space-12 mt-space-8 overflow-x-auto rounded-md border border-border font-mono text-type-12"
              data-testid="catalog-audience-api-sample"
            >
              {JSON.stringify(
                highlights.publicApiProfile?.syntheticSampleJson ?? {},
                null,
                2
              )}
            </pre>
          </div>
          <ol className="pl-space-20 list-decimal space-y-space-4 text-type-14">
            {(highlights.publicApiProfile?.onboardingNextSteps ?? []).map(
              (step) => (
                <li key={step}>{step}</li>
              )
            )}
          </ol>
          <Button asChild size="sm" variant="outline">
            <Link
              to={highlights.publicApiHref}
              data-testid="catalog-audience-public-api-metadata"
            >
              {locale === "zh-TW"
                ? t("catalog.audience.externalPartners.fullDocsZh")
                : t("catalog.audience.externalPartners.fullDocsEn")}
            </Link>
          </Button>
        </div>
      )}
    </Panel>
  );
}
