import { Link, useNavigation } from "react-router";

import { GuestCatalogAiBoundaryHint } from "~/components/shared/auth/GuestCatalogAiBoundaryHint";
import { FacetChip } from "~/components/shared/product/FacetChip";
import { ProductPageHeader } from "~/components/shared/product/ProductPageShell";
import { ProductResultsShell } from "~/components/shared/product/ProductResultsShell";
import { ResultsPagination } from "~/components/shared/product/ResultsPagination";
import { Badge } from "~/components/ui/Badge";
import { Button } from "~/components/ui/Button";
import { Callout } from "~/components/ui/Callout";
import { DataTable } from "~/components/ui/DataTable";
import { Input } from "~/components/ui/Input";
import { Stack } from "~/components/ui/Stack";
import { StatusChip } from "~/components/ui/StatusChip";
import { Toolbar } from "~/components/ui/Toolbar";
import { trackSearchSubmitted } from "~/lib/analytics/track";
import {
  CATALOG_RESULT_NAME_LINK_CLASS,
  PRODUCT_TABLE_LINK_CLASS,
} from "~/lib/experience-nav";
import type { CatalogTransparencyContext } from "~/shared/governance/catalog-transparency";
import { useI18n } from "~/shared/i18n/context";
import {
  buildCrossPageContractAttrs,
  buildMetadataSearchUrl,
} from "~/shared/navigation";

import { buildStorefrontShopUrl } from "../../../config/deployment-urls.mjs";
import { showCatalogIndustryFacets } from "./catalog-industry-facets";
import { showMetalcraftTaskStrip } from "./catalog-journey";
import { resolveCatalogMatchBanner } from "./catalog-match-banner";
import {
  resolveCatalogPrimaryVerdict,
  shouldSuppressCatalogEmptyTable,
} from "./catalog-primary-verdict";
import type { CatalogSearchViewModel } from "./catalog-search.types";
import { executionToResultState } from "./catalog-search-execution";
import {
  buildCatalogSearchUrl,
  type CatalogSearchUrlParams,
} from "./catalog-search-url";
import { CatalogCompactStatusBar } from "./CatalogCompactStatusBar";
import { CatalogEnterpriseSurfaceHeader } from "./CatalogEnterpriseSurfaceHeader";
import { CatalogMetalcraftTaskStrip } from "./CatalogMetalcraftTaskStrip";
import { CatalogPortalAudienceEntry } from "./CatalogPortalAudienceEntry";
import {
  CatalogRecommendedResult,
  isFixedDailyOrdersDemo,
  pickCatalogRecommendedRow,
} from "./CatalogRecommendedResult";
import { CatalogSearchResiliencePanel } from "./CatalogSearchResiliencePanel";
import { CatalogSearchVerdictStack } from "./CatalogSearchVerdictStack";
import { DailyOrdersJourneyBoundary } from "./DailyOrdersJourneyBoundary";
import { EnterpriseCatalogStatePanel } from "./EnterpriseCatalogStatePanel";
import { NxPlaygroundEventSourceShortcut } from "./NxPlaygroundEventSourceShortcut";
import { PlinthProductDataSourceShortcut } from "./PlinthProductDataSourceShortcut";

export type CatalogSearchPanelProps = {
  model: CatalogSearchViewModel;
  transparency?: CatalogTransparencyContext;
};

const MATERIAL_VALUES = [
  "sterling_silver",
  "fine_silver",
  "gold",
  "copper",
  "bronze",
] as const;

const PRODUCT_TYPE_VALUES = [
  "experience",
  "physical",
  "material",
  "tool",
  "venue_rental",
] as const;

const STANDARD_CHIP_CODES = ["925", "999", "14K", "18K", "950"] as const;

const STANDARD_LABELS: Record<(typeof STANDARD_CHIP_CODES)[number], string> = {
  "925": "925 銀",
  "999": "純銀 999",
  "14K": "14K 金",
  "18K": "18K 金",
  "950": "鉑金 950",
};

type Translate = (key: string, vars?: Record<string, string>) => string;

function buildResultsDescription(
  model: CatalogSearchViewModel,
  t: Translate
): string {
  const { pagination } = model;
  const parts = [
    t("catalog.results.rows", { count: String(pagination.total) }),
  ];
  if (model.query)
    parts.push(t("catalog.results.matching", { query: model.query }));
  if (model.activeType) parts.push(`type=${model.activeType}`);
  if (model.activeMaterial) parts.push(`material=${model.activeMaterial}`);
  if (model.activeStandard) parts.push(`standard=${model.activeStandard}`);
  if (model.activeProductType)
    parts.push(`productType=${model.activeProductType}`);
  if (model.activeAuctionEligible) parts.push("auctionEligible");
  if (model.sourceCounts && model.phase === "hybrid") {
    parts.push(
      t("catalog.results.sources", {
        knowledge: String(model.sourceCounts.knowledge),
        metadata: String(model.sourceCounts.metadata),
        catalog: String(model.sourceCounts.catalog),
      })
    );
  }
  if (pagination.totalPages > 1) {
    parts.push(
      t("catalog.results.pageOf", {
        page: String(pagination.page),
        total: String(pagination.totalPages),
      })
    );
  }
  return parts.join(" · ");
}

function CatalogFacetFilters({
  model,
  base,
  standardLabels,
}: {
  model: CatalogSearchViewModel;
  base: CatalogSearchUrlParams;
  standardLabels: Map<string, string>;
}) {
  const { t } = useI18n();
  const allLabel = t("catalog.filters.all");
  const showIndustry = showCatalogIndustryFacets(model);
  return (
    <div
      className="space-y-stack-dense rounded-[var(--radius)] border border-border bg-card p-space-16"
      aria-label={t("catalog.filters")}
    >
      <h2 className="text-type-16 font-medium text-foreground">
        {t("catalog.filters")}
      </h2>
      <div className="flex flex-wrap gap-stack">
        <fieldset className="space-y-space-4">
          <legend className="text-type-12 font-medium text-muted-foreground">
            {t("catalog.filters.type")}
          </legend>
          <div className="flex flex-wrap gap-space-4">
            <FacetChip
              to={buildCatalogSearchUrl({
                ...base,
                type: undefined,
              })}
              active={!model.activeType}
            >
              {allLabel}
            </FacetChip>
            {model.filters[0]?.options.map((opt) => (
              <FacetChip
                key={opt.value}
                to={buildCatalogSearchUrl({
                  ...base,
                  type: opt.value,
                })}
                active={model.activeType === opt.value}
              >
                {opt.label}
              </FacetChip>
            ))}
          </div>
        </fieldset>

        {showIndustry ? (
          <>
            <fieldset className="space-y-space-4">
              <legend className="text-type-12 font-medium text-muted-foreground">
                {t("catalog.filters.material")}
              </legend>
              <div className="flex flex-wrap gap-space-4">
                <FacetChip
                  to={buildCatalogSearchUrl({
                    ...base,
                    material: undefined,
                  })}
                  active={!model.activeMaterial}
                >
                  {allLabel}
                </FacetChip>
                {MATERIAL_VALUES.map((value) => (
                  <FacetChip
                    key={value}
                    to={buildCatalogSearchUrl({
                      ...base,
                      material: value,
                    })}
                    active={model.activeMaterial === value}
                  >
                    {t(`catalog.filters.material.${value}`)}
                  </FacetChip>
                ))}
              </div>
            </fieldset>

            <fieldset className="space-y-space-4">
              <legend className="text-type-12 font-medium text-muted-foreground">
                {t("catalog.filters.standard")}
              </legend>
              <div className="flex flex-wrap gap-space-4">
                <FacetChip
                  to={buildCatalogSearchUrl({
                    ...base,
                    standard: undefined,
                  })}
                  active={!model.activeStandard}
                >
                  {allLabel}
                </FacetChip>
                {STANDARD_CHIP_CODES.map((code) => (
                  <FacetChip
                    key={code}
                    to={buildCatalogSearchUrl({
                      ...base,
                      standard: code,
                    })}
                    active={model.activeStandard === code}
                    title={standardLabels.get(code) ?? code}
                  >
                    {code}
                  </FacetChip>
                ))}
              </div>
            </fieldset>

            <fieldset className="space-y-space-4">
              <legend className="text-type-12 font-medium text-muted-foreground">
                {t("catalog.filters.productType")}
              </legend>
              <div className="flex flex-wrap gap-space-4">
                <FacetChip
                  to={buildCatalogSearchUrl({
                    ...base,
                    productType: undefined,
                  })}
                  active={!model.activeProductType}
                >
                  {allLabel}
                </FacetChip>
                {PRODUCT_TYPE_VALUES.map((value) => (
                  <FacetChip
                    key={value}
                    to={buildCatalogSearchUrl({
                      ...base,
                      productType: value,
                    })}
                    active={model.activeProductType === value}
                  >
                    {t(`catalog.filters.productType.${value}`)}
                  </FacetChip>
                ))}
              </div>
            </fieldset>

            <fieldset className="space-y-space-4">
              <legend className="text-type-12 font-medium text-muted-foreground">
                {t("catalog.filters.auction")}
              </legend>
              <div className="flex flex-wrap gap-space-4">
                <FacetChip
                  to={buildCatalogSearchUrl({
                    ...base,
                    auctionEligible: undefined,
                  })}
                  active={!model.activeAuctionEligible}
                >
                  {allLabel}
                </FacetChip>
                <FacetChip
                  to={buildCatalogSearchUrl({
                    ...base,
                    auctionEligible: true,
                  })}
                  active={Boolean(model.activeAuctionEligible)}
                >
                  {t("catalog.filters.auctionEligible")}
                </FacetChip>
              </div>
            </fieldset>
          </>
        ) : null}
      </div>
    </div>
  );
}

function CatalogKnowledgeHits({ model }: { model: CatalogSearchViewModel }) {
  const { t } = useI18n();
  const knowledgeRows = model.knowledgeResults ?? [];
  if (knowledgeRows.length === 0) return null;
  return (
    <section
      className="space-y-stack-dense"
      data-testid="catalog-knowledge-section"
    >
      <h2 className="mb-space-4 text-type-16 font-medium text-foreground">
        {t("catalog.knowledge.title")}
      </h2>
      <p className="mb-space-8 text-type-14 text-muted-foreground">
        {t("catalog.knowledge.desc")}
      </p>
      <div className="space-y-space-8">
        {knowledgeRows.map((row) => {
          const card = (
            <>
              <div className="min-w-0 space-y-space-4">
                <p className="text-sm font-medium text-primary">{row.name}</p>
                <p className="line-clamp-2 text-type-12 text-muted-foreground">
                  {row.description}
                </p>
              </div>
              <Badge variant="outline" className="text-type-12 capitalize">
                {row.itemType}
              </Badge>
            </>
          );
          const shellClass =
            "flex flex-wrap items-start justify-between gap-space-8 rounded-[var(--radius)] border border-border bg-card px-space-16 py-space-16 transition-colors hover:border-primary";
          return row.detailHref ? (
            <Link
              key={`knowledge-${row.id}`}
              to={row.detailHref}
              className={shellClass}
              data-testid={`catalog-knowledge-card-${row.id}`}
            >
              {card}
            </Link>
          ) : (
            <div
              key={`knowledge-${row.id}`}
              className={shellClass}
              data-testid={`catalog-knowledge-card-${row.id}`}
            >
              {card}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function catalogFacetHiddenFields(
  model: CatalogSearchViewModel
): { name: string; value: string }[] {
  const entries: { name: string; value: string }[] = [];
  if (model.activeMaterial) {
    entries.push({ name: "material", value: model.activeMaterial });
  }
  if (model.activeStandard) {
    entries.push({ name: "standard", value: model.activeStandard });
  }
  if (model.activeProductType) {
    entries.push({ name: "productType", value: model.activeProductType });
  }
  if (model.activeAuctionEligible) {
    entries.push({ name: "auctionEligible", value: "true" });
  }
  return entries;
}

function catalogSearchHiddenFieldEntries(
  model: CatalogSearchViewModel
): { name: string; value: string }[] {
  const entries: { name: string; value: string }[] = [];
  if (model.intent) entries.push({ name: "intent", value: model.intent });
  if (model.activeType) entries.push({ name: "type", value: model.activeType });
  entries.push(...catalogFacetHiddenFields(model));
  if (model.packId) entries.push({ name: "pack", value: model.packId });
  if (model.journeyTask)
    entries.push({ name: "task", value: model.journeyTask });
  if (model.portalAudience && model.portalAudience !== "internal-ops") {
    entries.push({ name: "audience", value: model.portalAudience });
  }
  if (model.scopePublic) entries.push({ name: "scope", value: "public" });
  const deepLink = model.plinthProductDeepLink;
  if (deepLink?.productId) {
    entries.push({ name: "productId", value: deepLink.productId });
  }
  if (deepLink?.source) {
    entries.push({ name: "source", value: deepLink.source });
  }
  return entries;
}

function CatalogSearchHiddenFields({
  model,
}: {
  model: CatalogSearchViewModel;
}) {
  return (
    <>
      {catalogSearchHiddenFieldEntries(model).map((field) => (
        <input
          key={field.name}
          type="hidden"
          name={field.name}
          value={field.value}
        />
      ))}
    </>
  );
}

function CatalogSearchForm({ model }: { model: CatalogSearchViewModel }) {
  const { t } = useI18n();
  const hasQuery = Boolean(model.query.trim());
  const hasFacets =
    Boolean(model.activeType) ||
    Boolean(model.activeMaterial) ||
    Boolean(model.activeStandard) ||
    Boolean(model.activeProductType) ||
    Boolean(model.activeAuctionEligible);
  return (
    <Toolbar appearance="plain" className="gap-space-16">
      <form
        method="get"
        className="flex w-full flex-col gap-stack-dense sm:flex-row"
        onSubmit={(event) => {
          const raw = new FormData(event.currentTarget).get("q");
          const queryLength = typeof raw === "string" ? raw.trim().length : 0;
          trackSearchSubmitted({ surface: "catalog_search", queryLength });
        }}
      >
        <CatalogSearchHiddenFields model={model} />
        <Input
          name="q"
          defaultValue={model.query}
          placeholder={
            model.scopePublic
              ? t("catalog.plinth.search.placeholder")
              : t("catalog.search.placeholder")
          }
          aria-label={t("catalog.search.aria")}
          className="flex-1"
        />
        <Button type="submit" data-testid="catalog-search-submit">
          {t("catalog.search.submit")}
        </Button>
      </form>
      {hasQuery || hasFacets ? (
        <div
          className="flex flex-wrap gap-space-8"
          data-testid="catalog-search-recovery"
        >
          {hasQuery ? (
            <Button asChild variant="outline" size="sm">
              <Link
                to={buildCatalogSearchUrl({
                  q: "",
                  type: model.activeType,
                  intent: model.intent,
                  pack: model.packId,
                  task: model.journeyTask,
                  audience: model.portalAudience,
                  material: model.activeMaterial,
                  standard: model.activeStandard,
                  productType: model.activeProductType,
                  auctionEligible: model.activeAuctionEligible,
                })}
                data-testid="catalog-search-clear-query"
              >
                {t("catalog.search.clearQuery")}
              </Link>
            </Button>
          ) : null}
          {hasFacets ? (
            <Button asChild variant="outline" size="sm">
              <Link
                to={buildCatalogSearchUrl({
                  q: model.query,
                  intent: model.intent,
                  pack: model.packId,
                  task: model.journeyTask,
                  audience: model.portalAudience,
                })}
                data-testid="catalog-search-clear"
              >
                {t("catalog.search.clearFilters")}
              </Link>
            </Button>
          ) : null}
        </div>
      ) : null}
      <GuestCatalogAiBoundaryHint className="px-space-4 text-type-12 leading-snug text-muted-foreground" />
    </Toolbar>
  );
}

function CatalogEmptyAction({ model }: { model: CatalogSearchViewModel }) {
  const { t } = useI18n();
  if (model.scopePublic) {
    return <PlinthPublicEmptyAction model={model} />;
  }
  const hasQuery = Boolean(model.query.trim());
  const hasFacets =
    Boolean(model.activeType) ||
    Boolean(model.activeMaterial) ||
    Boolean(model.activeStandard) ||
    Boolean(model.activeProductType) ||
    Boolean(model.activeAuctionEligible);
  return (
    <div
      className="flex flex-col items-center gap-space-8 sm:flex-row"
      data-testid="catalog-empty-recovery"
    >
      {hasQuery ? (
        <Button asChild variant="outline" size="sm">
          <Link
            to={buildCatalogSearchUrl({
              q: "",
              type: model.activeType,
              intent: model.intent,
              pack: model.packId,
              task: model.journeyTask,
              audience: model.portalAudience,
              material: model.activeMaterial,
              standard: model.activeStandard,
              productType: model.activeProductType,
              auctionEligible: model.activeAuctionEligible,
            })}
          >
            {t("catalog.search.clearQuery")}
          </Link>
        </Button>
      ) : null}
      {hasFacets ? (
        <Button asChild variant="outline" size="sm">
          <Link
            to={buildCatalogSearchUrl({
              q: model.query,
              intent: model.intent,
              pack: model.packId,
              task: model.journeyTask,
              audience: model.portalAudience,
            })}
            data-testid="catalog-search-clear"
          >
            {t("catalog.search.clearFilters")}
          </Link>
        </Button>
      ) : null}
      <Link
        to={buildMetadataSearchUrl({
          q: model.query,
          type: model.activeType,
          intent: model.intent,
          material: model.activeMaterial,
          standard: model.activeStandard,
          productType: model.activeProductType,
          auctionEligible: model.activeAuctionEligible,
        })}
        className="text-sm font-medium text-primary hover:underline"
      >
        {t("nav.metadata")} →
      </Link>
    </div>
  );
}

function PlinthPublicEmptyAction({ model }: { model: CatalogSearchViewModel }) {
  const { t, locale } = useI18n();
  const storefrontLocale = locale === "en" ? "en" : "zh-TW";
  const shopHref = buildStorefrontShopUrl(storefrontLocale);
  return (
    <div
      className="flex flex-col items-center gap-space-16 sm:flex-row"
      data-testid="plinth-public-empty-actions"
    >
      <Button
        asChild
        variant="outline"
        size="sm"
        data-testid="plinth-public-empty-edit-query"
      >
        <Link
          to={buildCatalogSearchUrl({
            q: "",
            pack: model.packId,
            scope: "public",
          })}
        >
          {t("catalog.plinth.empty.editQuery")}
        </Link>
      </Button>
      <Button asChild size="sm" data-testid="plinth-public-empty-back-market">
        <a href={shopHref} rel="noopener noreferrer">
          {t("catalog.plinth.empty.backToMarket")}
        </a>
      </Button>
    </div>
  );
}

function PlinthMirrorFreshnessNote({
  model,
  t,
}: {
  model: CatalogSearchViewModel;
  t: (key: string, vars?: Record<string, string>) => string;
}) {
  const indexedAt = model.plinthMirrorProvenance?.indexedAt;
  if (!indexedAt) return null;
  const display = indexedAt.replace(/\.\d{3}Z$/, "Z").slice(0, 19);
  return (
    <Callout
      tone="info"
      role="note"
      data-testid="plinth-mirror-freshness"
      className="text-type-14"
    >
      <p>{t("catalog.plinth.mirror.indexedAt", { indexedAt: display })}</p>
      <p className="mt-space-4 text-muted-foreground">
        {t("catalog.plinth.mirror.authorityNote")}
      </p>
    </Callout>
  );
}

function PlinthPublicNoMatchBanner({
  model,
  t,
}: {
  model: CatalogSearchViewModel;
  t: (key: string, vars?: Record<string, string>) => string;
}) {
  if (!model.scopePublic || !model.query.trim()) return null;
  if (model.plinthProductDeepLink?.status === "unsynced") return null;
  if (model.plinthProductDeepLink?.status === "resolved") return null;
  if ((model.sourceCounts?.plinth ?? 0) > 0) return null;
  return (
    <Callout tone="info" role="status" data-testid="plinth-public-not-found">
      {t("catalog.plinth.match.notFound", { query: model.query })}
    </Callout>
  );
}

function PlinthUnsyncedProductNotice({
  model,
  t,
}: {
  model: CatalogSearchViewModel;
  t: (key: string, vars?: Record<string, string>) => string;
}) {
  const deepLink = model.plinthProductDeepLink;
  if (deepLink?.status !== "unsynced" || !deepLink.storefrontWorksUrl) {
    return null;
  }
  const browseHref = buildCatalogSearchUrl({
    q: "",
    pack: model.packId,
    scope: "public",
  });
  return (
    <Callout
      tone="warning"
      role="status"
      data-testid="plinth-product-unsynced-notice"
    >
      <p className="text-type-14">
        {t("catalog.plinth.unsynced.body", { productId: deepLink.productId })}
      </p>
      <div className="mt-space-16 flex flex-col gap-space-8 sm:flex-row sm:flex-wrap">
        <Button asChild size="sm" data-testid="plinth-unsynced-back-plinth">
          <a href={deepLink.storefrontWorksUrl} rel="noopener noreferrer">
            {t("catalog.plinth.unsynced.backToPlinth")}
          </a>
        </Button>
        <Button
          asChild
          variant="outline"
          size="sm"
          data-testid="plinth-unsynced-browse-catalog"
        >
          <Link to={browseHref}>
            {t("catalog.plinth.unsynced.browseCatalog")}
          </Link>
        </Button>
      </div>
    </Callout>
  );
}

function CatalogRelatedSuggestionsSection({
  model,
  t,
}: {
  model: CatalogSearchViewModel;
  t: (key: string, vars?: Record<string, string>) => string;
}) {
  if ((model.relatedSuggestions?.length ?? 0) === 0) return null;
  return (
    <section
      className="space-y-space-8"
      data-testid="catalog-related-suggestions"
      aria-label={t("catalog.match.relatedTitle")}
    >
      <h2 className="text-type-16 font-semibold text-foreground">
        {t("catalog.match.relatedTitle")}
      </h2>
      <p className="text-type-14 text-muted-foreground">
        {t("catalog.match.relatedHint")}
      </p>
      <ul className="list-disc space-y-space-4 pl-space-16 text-type-14">
        {model.relatedSuggestions?.map((row) => (
          <li key={row.id}>
            {row.detailHref ? (
              <Link to={row.detailHref} className={PRODUCT_TABLE_LINK_CLASS}>
                {row.name}
              </Link>
            ) : (
              row.name
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function CatalogLegacyMatchBanners({
  model,
  banner,
  t,
}: {
  model: CatalogSearchViewModel;
  banner: ReturnType<typeof resolveCatalogMatchBanner>;
  t: (key: string, vars?: Record<string, string>) => string;
}) {
  if (model.enterpriseCatalogState) return null;
  return (
    <>
      {banner?.kind === "noTypeWithRelated" ? (
        <Callout
          tone="info"
          role="status"
          data-testid="catalog-asset-no-type-match"
        >
          {t("catalog.match.noTypeWithRelated", {
            query: model.query,
            type: banner.type,
            count: String(banner.relatedCount),
          })}
        </Callout>
      ) : null}
      {banner?.kind === "notFound" ? (
        <Callout
          tone="info"
          role="status"
          data-testid="catalog-asset-not-found"
        >
          {t("catalog.match.notFound", {
            query: model.query,
            scope: (model.scopeClassifications ?? ["public"]).join(", "),
          })}
        </Callout>
      ) : null}
    </>
  );
}

function CatalogExactPartialHints({
  model,
  banner,
  t,
}: {
  model: CatalogSearchViewModel;
  banner: ReturnType<typeof resolveCatalogMatchBanner>;
  t: (key: string, vars?: Record<string, string>) => string;
}) {
  return (
    <>
      {banner?.kind === "exact" ? (
        <p
          className="text-type-14 text-muted-foreground"
          data-testid="catalog-asset-match-exact"
        >
          {t("catalog.match.exact", { query: model.query })}
        </p>
      ) : null}
      {banner?.kind === "partial" ? (
        <p
          className="text-type-14 text-muted-foreground"
          data-testid="catalog-asset-match-partial"
        >
          {t("catalog.match.partial", { query: model.query })}
        </p>
      ) : null}
    </>
  );
}

function CatalogAssetMatchSection({
  model,
  t,
}: {
  model: CatalogSearchViewModel;
  t: (key: string, vars?: Record<string, string>) => string;
}) {
  const banner = resolveCatalogMatchBanner(model);
  const enterpriseState = model.enterpriseCatalogState;
  const showLegacyEnterprisePanel =
    enterpriseState?.kind === "product_scope_no_live_warehouse";

  return (
    <>
      {showLegacyEnterprisePanel && enterpriseState ? (
        <EnterpriseCatalogStatePanel
          state={enterpriseState}
          model={model}
          t={t}
        />
      ) : null}
      <CatalogLegacyMatchBanners model={model} banner={banner} t={t} />
      <CatalogExactPartialHints model={model} banner={banner} t={t} />
      <CatalogRelatedSuggestionsSection model={model} t={t} />
    </>
  );
}

export function CatalogSearchPanel({
  model,
  transparency,
}: CatalogSearchPanelProps) {
  if (model.nxPlaygroundEventSource) {
    return (
      <NxPlaygroundCatalogSearchPanel
        model={model}
        transparency={transparency}
      />
    );
  }
  if (model.scopePublic) {
    return (
      <PlinthPublicCatalogSearchPanel
        model={model}
        transparency={transparency}
      />
    );
  }
  return (
    <EnterpriseCatalogSearchPanel model={model} transparency={transparency} />
  );
}

function NxPlaygroundCatalogSearchPanel({
  model,
  transparency,
}: CatalogSearchPanelProps) {
  const { t } = useI18n();
  return (
    <Stack gap="md">
      <ProductPageHeader
        title={t("catalog.nxPlayground.page.title")}
        description={t("catalog.nxPlayground.page.lead")}
      />
      <CatalogCompactStatusBar model={model} transparency={transparency} />
      <NxPlaygroundEventSourceShortcut model={model} />
    </Stack>
  );
}

function PlinthPublicCatalogSearchPanel({
  model,
  transparency,
}: CatalogSearchPanelProps) {
  const { t } = useI18n();
  const { pagination } = model;
  const base = {
    q: model.query,
    intent: model.intent,
    pack: model.packId,
    scope: "public" as const,
  };
  const navigation = useNavigation();
  const isLoading =
    navigation.state === "loading" &&
    navigation.location?.pathname === "/catalog-search";
  const assetRows = model.results;

  return (
    <Stack gap="md">
      <ProductPageHeader
        title={t("catalog.plinth.results.title")}
        description={t("catalog.plinth.page.lead")}
      />
      <CatalogCompactStatusBar model={model} transparency={transparency} />
      <PlinthProductDataSourceShortcut model={model} />
      <PlinthMirrorFreshnessNote model={model} t={t} />
      {model.enterpriseCatalogState ? (
        <EnterpriseCatalogStatePanel
          state={model.enterpriseCatalogState}
          model={model}
          t={t}
        />
      ) : (
        <PlinthPublicNoMatchBanner model={model} t={t} />
      )}
      <PlinthUnsyncedProductNotice model={model} t={t} />
      <div
        className="flex flex-col gap-space-8 rounded-[var(--radius)] border border-border bg-card p-space-16"
        data-testid="catalog-search-filters"
      >
        <CatalogSearchForm model={model} />
      </div>
      {assetRows.length > 0 ? (
        <p
          className="text-type-14 text-muted-foreground"
          data-testid="catalog-row-click-hint"
        >
          {t("catalog.results.rowHint")}
        </p>
      ) : null}
      <ProductResultsShell
        title={t("catalog.plinth.results.title")}
        isLoading={isLoading}
        isEmpty={assetRows.length === 0}
        loadingLabel={t("results.loading")}
        skeletonRows={3}
        emptyMessage={
          model.plinthProductDeepLink?.status === "unsynced"
            ? t("catalog.plinth.unsynced.title", {
                productId: model.plinthProductDeepLink.productId,
              })
            : t("catalog.plinth.empty.message")
        }
        emptyAction={
          model.plinthProductDeepLink?.status === "unsynced" ? null : (
            <CatalogEmptyAction model={model} />
          )
        }
        pagination={
          <ResultsPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            prevHref={buildCatalogSearchUrl({
              ...base,
              page: pagination.page - 1,
            })}
            nextHref={buildCatalogSearchUrl({
              ...base,
              page: pagination.page + 1,
            })}
            nofollow
          />
        }
      >
        <DataTable
          columns={[
            {
              key: "name",
              header: t("catalog.col.name"),
              className: "min-w-40 whitespace-nowrap",
              accessor: (row) =>
                row.shopHref ? (
                  <a
                    href={row.shopHref}
                    className={CATALOG_RESULT_NAME_LINK_CLASS}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid={`catalog-plinth-shop-${row.id}`}
                  >
                    {row.name}
                  </a>
                ) : (
                  <span className="whitespace-nowrap font-medium text-foreground">
                    {row.name}
                  </span>
                ),
            },
            {
              key: "description",
              header: t("catalog.col.description"),
              accessor: (row) =>
                row.shopHref ? (
                  <a
                    href={row.shopHref}
                    className="line-clamp-2 text-muted-foreground underline-offset-4 hover:underline"
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid={`catalog-plinth-description-${row.id}`}
                  >
                    {row.description}
                  </a>
                ) : (
                  <span className="line-clamp-2 text-muted-foreground">
                    {row.description}
                  </span>
                ),
            },
            {
              key: "type",
              header: t("catalog.col.type"),
              align: "right",
              accessor: (row) => (
                <StatusChip status="info">{row.itemType}</StatusChip>
              ),
            },
          ]}
          rows={assetRows}
          getRowKey={(row) => row.id}
        />
      </ProductResultsShell>
    </Stack>
  );
}

function shouldShowCatalogRecommendedResult(
  model: CatalogSearchViewModel,
  assetRowCount: number,
  suppressEmptyTable: boolean,
  verdictKind: string | undefined
): boolean {
  const pinned = pickCatalogRecommendedRow(model);
  if (isFixedDailyOrdersDemo(model, pinned)) return true;
  return assetRowCount > 0 && !suppressEmptyTable && verdictKind !== "empty";
}

function catalogSearchResultState(
  model: CatalogSearchViewModel,
  primaryVerdict: ReturnType<typeof resolveCatalogPrimaryVerdict>
) {
  const execution = model.catalogExecution;
  if (execution && execution.kind !== "ready") {
    return executionToResultState(execution);
  }
  return primaryVerdict?.kind ?? "ready";
}

function resolveCatalogContractAssetId(
  primaryVerdict: ReturnType<typeof resolveCatalogPrimaryVerdict>,
  model: CatalogSearchViewModel
): string | undefined {
  if (primaryVerdict?.kind === "restricted_found") {
    return primaryVerdict.assetId;
  }
  return model.assetMatch?.exactAssetId ?? undefined;
}

function catalogResultsHeading(
  model: CatalogSearchViewModel,
  t: Translate
): string {
  return (model.sourceCounts?.knowledge ?? 0) > 0
    ? t("catalog.results.assets")
    : t("catalog.results");
}

function EnterpriseCatalogSearchPanel({
  model,
  transparency,
}: CatalogSearchPanelProps) {
  const { t } = useI18n();
  const { pagination } = model;
  const base = {
    q: model.query,
    type: model.activeType,
    intent: model.intent,
    pack: model.packId,
    material: model.activeMaterial,
    standard: model.activeStandard,
    productType: model.activeProductType,
    auctionEligible: model.activeAuctionEligible,
  };
  const navigation = useNavigation();
  const isLoading =
    navigation.state === "loading" &&
    navigation.location?.pathname === "/catalog-search";

  const standardLabels = new Map(Object.entries(STANDARD_LABELS));

  const assetRows = model.results.filter((row) => row.source !== "knowledge");
  const primaryVerdict = resolveCatalogPrimaryVerdict(
    model,
    model.enterpriseCatalogState
  );
  const suppressEmptyTable = shouldSuppressCatalogEmptyTable(primaryVerdict);
  const contractAttrs = buildCrossPageContractAttrs({
    packId: model.packId,
    assetId: resolveCatalogContractAssetId(primaryVerdict, model),
    purpose: "catalog-search",
    resultState: catalogSearchResultState(model, primaryVerdict),
  });

  const taskStripVisible = showMetalcraftTaskStrip(
    model.packId,
    model.journeyTask
  );

  const audienceEntry = model.portalAudienceHighlights ? (
    <CatalogPortalAudienceEntry
      model={model}
      highlights={model.portalAudienceHighlights}
    />
  ) : null;

  const recommendedVisible = shouldShowCatalogRecommendedResult(
    model,
    assetRows.length,
    suppressEmptyTable,
    primaryVerdict?.kind
  );

  return (
    <Stack gap="md" data-testid="catalog-search-surface" {...contractAttrs}>
      <CatalogEnterpriseSurfaceHeader model={model} t={t} />
      <div className="space-y-space-16 rounded-[var(--radius)] border border-border bg-card p-space-16">
        <CatalogCompactStatusBar
          model={model}
          transparency={transparency}
          className="border-0 bg-transparent p-0"
        />
        <div
          className="flex flex-col gap-space-8"
          data-testid="catalog-search-filters"
        >
          <CatalogSearchForm model={model} />
        </div>
      </div>
      <div
        className="flex flex-col gap-space-8"
        data-testid="catalog-search-secondary-filters"
      >
        <CatalogFacetFilters
          model={model}
          base={base}
          standardLabels={standardLabels}
        />
      </div>
      {model.facetWarning ? (
        <Callout tone="warning" role="status">
          {model.facetWarning}
        </Callout>
      ) : null}
      {model.catalogExecution && model.catalogExecution.kind !== "ready" ? (
        <CatalogSearchResiliencePanel
          model={model}
          execution={model.catalogExecution}
        />
      ) : null}
      {recommendedVisible ? (
        <CatalogRecommendedResult model={model} />
      ) : null}
      {assetRows.length > 0 ? (
        <p
          className="text-type-14 text-muted-foreground"
          data-testid="catalog-row-click-hint"
        >
          {t("catalog.results.rowHint")}
        </p>
      ) : null}
      <DailyOrdersJourneyBoundary task={model.journeyTask} />
      <CatalogSearchVerdictStack
        model={model}
        primaryVerdict={primaryVerdict}
        t={t}
      />
      <CatalogAssetMatchSection model={model} t={t} />
      {/* Integration journey: API rows before audience tabs; default: audience already above. */}
      <ProductResultsShell
        title={catalogResultsHeading(model, t)}
        description={buildResultsDescription(model, t)}
        isLoading={isLoading}
        isEmpty={assetRows.length === 0 && !suppressEmptyTable}
        loadingLabel={t("results.loading")}
        skeletonRows={3}
        emptyMessage={t("catalog.results.empty")}
        emptyAction={<CatalogEmptyAction model={model} />}
        pagination={
          <ResultsPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            prevHref={buildCatalogSearchUrl({
              ...base,
              page: pagination.page - 1,
            })}
            nextHref={buildCatalogSearchUrl({
              ...base,
              page: pagination.page + 1,
            })}
            nofollow
          />
        }
      >
        <DataTable
          columns={[
            {
              key: "name",
              header: t("catalog.col.name"),
              className: "min-w-40 whitespace-nowrap",
              accessor: (row) => (
                <div className="space-y-space-4">
                  {row.shopHref ? (
                    <a
                      href={row.shopHref}
                      className={CATALOG_RESULT_NAME_LINK_CLASS}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid={`catalog-plinth-shop-${row.id}`}
                    >
                      {row.name}
                    </a>
                  ) : row.detailHref ? (
                    <Link
                      to={row.detailHref}
                      className={CATALOG_RESULT_NAME_LINK_CLASS}
                      data-testid={`catalog-result-name-${row.id}`}
                    >
                      {row.name}
                    </Link>
                  ) : (
                    <span className="font-medium text-foreground">
                      {row.name}
                    </span>
                  )}
                  {row.facets &&
                  (row.facets.standards.length > 0 ||
                    row.facets.materials.length > 0) ? (
                    <div className="flex flex-wrap gap-space-4">
                      {row.facets.standards.map((code) => (
                        <Link
                          key={code}
                          to={buildCatalogSearchUrl({
                            ...base,
                            standard: code,
                            page: 1,
                          })}
                          rel="nofollow"
                          className="inline-flex rounded-[var(--radius-sm)] border border-border px-space-4 py-space-2 text-type-12 text-muted-foreground hover:border-primary hover:text-foreground"
                        >
                          {code}
                        </Link>
                      ))}
                      {row.facets.materials.slice(0, 2).map((material) => (
                        <Link
                          key={material}
                          to={buildCatalogSearchUrl({
                            ...base,
                            material,
                            page: 1,
                          })}
                          rel="nofollow"
                          className="border-border/60 inline-flex rounded-[var(--radius-sm)] border px-space-4 py-space-2 text-type-12 text-muted-foreground hover:border-primary hover:text-foreground"
                        >
                          {material.replace(/_/g, " ")}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              ),
            },
            {
              key: "description",
              header: t("catalog.col.description"),
              accessor: (row) =>
                row.detailHref ? (
                  <Link
                    to={row.detailHref}
                    className="line-clamp-2 text-muted-foreground underline-offset-4 hover:underline"
                    data-testid={`catalog-result-description-${row.id}`}
                  >
                    {row.description}
                  </Link>
                ) : (
                  <span className="line-clamp-2 text-muted-foreground">
                    {row.description}
                  </span>
                ),
            },
            {
              key: "owner",
              header: t("catalog.col.owner"),
              accessor: (row) => (
                <span className="block max-w-40 truncate text-muted-foreground">
                  {row.owner ? row.owner : "—"}
                </span>
              ),
            },
            {
              key: "classification",
              header: t("catalog.col.class"),
              accessor: (row) =>
                row.classification ? (
                  <StatusChip
                    status={
                      row.classification === "PII" ||
                      row.classification === "confidential"
                        ? "warning"
                        : "neutral"
                    }
                  >
                    {row.classification}
                  </StatusChip>
                ) : (
                  <span className="text-muted-foreground">—</span>
                ),
            },
            {
              key: "updatedAt",
              header: t("catalog.col.updated"),
              accessor: (row) => (
                <span className="whitespace-nowrap font-mono text-type-12 text-muted-foreground">
                  {row.updatedAt ? row.updatedAt.slice(0, 10) : "—"}
                </span>
              ),
            },
            {
              key: "source",
              header: t("catalog.col.source"),
              align: "right",
              accessor: (row) => (
                <StatusChip status="neutral" className="capitalize">
                  {row.source}
                </StatusChip>
              ),
            },
            {
              key: "type",
              header: t("catalog.col.type"),
              align: "right",
              accessor: (row) => (
                <StatusChip status="info">{row.itemType}</StatusChip>
              ),
            },
          ]}
          rows={assetRows}
          getRowKey={(row) => `${row.source}-${row.id}`}
        />
      </ProductResultsShell>

      {taskStripVisible ? <CatalogMetalcraftTaskStrip model={model} /> : null}
      {audienceEntry}
      <CatalogKnowledgeHits model={model} />
    </Stack>
  );
}
