import { Form, Link, useNavigation } from "react-router";

import { FacetChip } from "~/components/shared/product/FacetChip";
import { ProductPageHeader } from "~/components/shared/product/ProductPageShell";
import { ProductResultsShell } from "~/components/shared/product/ProductResultsShell";
import { ResultsPagination } from "~/components/shared/product/ResultsPagination";
import { Badge } from "~/components/ui/Badge";
import { Button } from "~/components/ui/Button";
import { Callout } from "~/components/ui/Callout";
import { DataTable } from "~/components/ui/DataTable";
import { Input } from "~/components/ui/Input";
import { Select } from "~/components/ui/Select";
import { Stack } from "~/components/ui/Stack";
import { StatusChip } from "~/components/ui/StatusChip";
import { Toolbar } from "~/components/ui/Toolbar";
import { PRODUCT_TABLE_LINK_CLASS } from "~/lib/experience-nav";
import { API_CONTEXT_PACK_SELECT } from "~/shared/api/paths";
import type {
  ContextPackManifestContract,
  MetadataAssetSummaryContract,
} from "~/shared/contracts";
import { useI18n } from "~/shared/i18n/context";
import { buildCatalogSearchUrl } from "~/shared/navigation";
import { packShowsIndustryFacetUi } from "~/shared/utils/industry-facet-ui";
import { buildKnowledgeChunkHref } from "~/shared/utils/knowledge-deeplink";

import type { MetadataKnowledgeHit } from "./metadata-knowledge";
import { buildMetadataSearchUrl } from "./metadata-search-url";

export type MetadataSearchIntent = "ai-fallback" | "manual";

export type MetadataSearchViewModel = {
  query: string;
  activeType?: string;
  activePackId: string;
  intent?: MetadataSearchIntent;
  activeMaterial?: string;
  activeStandard?: string;
  activeProductType?: string;
  activeAuctionEligible?: boolean;
  /** When URL facet values were invalid and cleared. */
  facetWarning?: string;
  packs: ContextPackManifestContract[];
  results: MetadataAssetSummaryContract[];
  /** Glossary and knowledge hits for a text query or industry facet. */
  knowledgeHits?: MetadataKnowledgeHit[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

export type MetadataSearchPanelProps = {
  model: MetadataSearchViewModel;
};

type Translate = (key: string, vars?: Record<string, string>) => string;

const TYPE_OPTIONS = ["Database", "Table", "API", "Dashboard"] as const;

const STANDARD_CHIP_CODES = ["925", "999", "14K", "18K", "950"] as const;

const MATERIAL_VALUES = [
  "sterling_silver",
  "fine_silver",
  "gold",
  "copper",
  "bronze",
] as const;

function buildResultsDescription(
  model: MetadataSearchViewModel,
  t: (key: string, vars?: Record<string, string>) => string
): string {
  const { pagination } = model;
  const parts = [
    t("metadata.results.assets", { count: String(pagination.total) }),
  ];
  if (model.query)
    parts.push(t("catalog.results.matching", { query: model.query }));
  if (model.activeType) parts.push(`type=${model.activeType}`);
  if (model.activeMaterial) parts.push(`material=${model.activeMaterial}`);
  if (model.activeStandard) parts.push(`standard=${model.activeStandard}`);
  if (model.activeProductType)
    parts.push(`productType=${model.activeProductType}`);
  if (model.activeAuctionEligible) parts.push("auctionEligible");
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

function HiddenFacetInputs({ model }: { model: MetadataSearchViewModel }) {
  return (
    <>
      {model.intent ? (
        <input type="hidden" name="intent" value={model.intent} />
      ) : null}
      {model.activeType ? (
        <input type="hidden" name="type" value={model.activeType} />
      ) : null}
      {model.activeMaterial ? (
        <input type="hidden" name="material" value={model.activeMaterial} />
      ) : null}
      {model.activeStandard ? (
        <input type="hidden" name="standard" value={model.activeStandard} />
      ) : null}
      {model.activeProductType ? (
        <input
          type="hidden"
          name="productType"
          value={model.activeProductType}
        />
      ) : null}
      {model.activeAuctionEligible ? (
        <input type="hidden" name="auctionEligible" value="true" />
      ) : null}
    </>
  );
}

function MetadataKnowledgeHits({
  hits,
  packId,
  intent,
  t,
}: {
  hits: MetadataKnowledgeHit[];
  packId: string;
  intent?: MetadataSearchIntent;
  t: Translate;
}) {
  if (hits.length === 0) return null;
  return (
    <section className="space-y-stack-dense">
      <h2 className="mb-space-4 text-type-16 font-medium text-foreground">
        {t("metadata.knowledge.title")}
      </h2>
      <p className="mb-space-8 text-type-14 text-muted-foreground">
        {t("metadata.knowledge.desc")}
      </p>
      <div className="space-y-space-8">
        {hits.map((hit) => (
          <article
            key={hit.id}
            className="space-y-space-8 rounded-[var(--radius)] border border-border bg-card p-space-16"
            data-testid={`metadata-knowledge-card-${hit.id}`}
          >
            <Link
              to={buildKnowledgeChunkHref(
                {
                  id: hit.id,
                  title: hit.title,
                  kind: hit.kind,
                  refs: hit.refs,
                  facets: hit.facets,
                },
                packId,
                intent
              )}
              className="hover:bg-muted/40 flex flex-wrap items-start justify-between gap-space-8"
            >
              <div className="min-w-0 space-y-space-4">
                <p className="text-sm font-medium text-primary hover:underline">
                  {hit.title}
                </p>
                <p
                  className={
                    hit.kind === "glossary"
                      ? "text-type-14 text-muted-foreground"
                      : "line-clamp-2 text-xs text-muted-foreground"
                  }
                >
                  {hit.text}
                </p>
                {hit.facets.standards.length > 0 ? (
                  <p className="text-type-12 text-muted-foreground">
                    {hit.facets.standards.join(" · ")}
                  </p>
                ) : null}
              </div>
              <Badge variant="outline" className="text-type-12 capitalize">
                {hit.kind}
              </Badge>
            </Link>
            {hit.relatedAssets.length > 0 ? (
              <div data-testid={`metadata-glossary-assets-${hit.id}`}>
                <p className="text-type-12 font-medium text-foreground">
                  {t("metadata.knowledge.related")}
                </p>
                <ul className="mt-space-4 flex flex-wrap gap-x-4 gap-y-2">
                  {hit.relatedAssets.map((asset) => (
                    <li key={asset.id}>
                      <Link
                        to={asset.href}
                        className={PRODUCT_TABLE_LINK_CLASS}
                      >
                        {asset.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}

function MetadataFacetFilters({
  model,
  allLabel,
  t,
}: {
  model: MetadataSearchViewModel;
  allLabel: string;
  t: Translate;
}) {
  const showIndustry =
    packShowsIndustryFacetUi(model.activePackId) ||
    Boolean(model.activeMaterial) ||
    Boolean(model.activeStandard);
  return (
    <div
      className="space-y-stack-dense rounded-[var(--radius)] border border-border bg-card p-space-16"
      aria-label={t("catalog.filters")}
    >
      <h2 className="text-type-16 font-medium text-foreground">
        {t("catalog.filters")}
      </h2>
      <fieldset className="mb-space-16 space-y-space-4">
        <legend className="text-type-12 font-medium text-muted-foreground">
          {t("catalog.filters.type")}
        </legend>
        <div className="flex flex-wrap gap-space-4">
          <FacetChip
            to={buildMetadataSearchUrl({
              q: model.query,
              pack: model.activePackId,
              intent: model.intent,
              material: model.activeMaterial,
              standard: model.activeStandard,
            })}
            active={!model.activeType}
          >
            {allLabel}
          </FacetChip>
          {TYPE_OPTIONS.map((opt) => (
            <FacetChip
              key={opt}
              to={buildMetadataSearchUrl({
                q: model.query,
                type: opt,
                pack: model.activePackId,
                intent: model.intent,
                material: model.activeMaterial,
                standard: model.activeStandard,
              })}
              active={model.activeType === opt}
            >
              {opt}
            </FacetChip>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-stack">
        {showIndustry ? (
          <>
            <fieldset className="space-y-space-4">
              <legend className="text-type-12 font-medium text-muted-foreground">
                {t("catalog.filters.material")}
              </legend>
              <div className="flex flex-wrap gap-space-4">
                <FacetChip
                  to={buildMetadataSearchUrl({
                    q: model.query,
                    type: model.activeType,
                    pack: model.activePackId,
                    intent: model.intent,
                    standard: model.activeStandard,
                  })}
                  active={!model.activeMaterial}
                >
                  {allLabel}
                </FacetChip>
                {MATERIAL_VALUES.map((value) => (
                  <FacetChip
                    key={value}
                    to={buildMetadataSearchUrl({
                      q: model.query,
                      type: model.activeType,
                      pack: model.activePackId,
                      intent: model.intent,
                      material: value,
                      standard: model.activeStandard,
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
                  to={buildMetadataSearchUrl({
                    q: model.query,
                    type: model.activeType,
                    pack: model.activePackId,
                    intent: model.intent,
                    material: model.activeMaterial,
                  })}
                  active={!model.activeStandard}
                >
                  {allLabel}
                </FacetChip>
                {STANDARD_CHIP_CODES.map((code) => (
                  <FacetChip
                    key={code}
                    to={buildMetadataSearchUrl({
                      q: model.query,
                      type: model.activeType,
                      pack: model.activePackId,
                      intent: model.intent,
                      material: model.activeMaterial,
                      standard: code,
                    })}
                    active={model.activeStandard === code}
                  >
                    {code}
                  </FacetChip>
                ))}
              </div>
            </fieldset>
          </>
        ) : null}
        <div className="flex w-full items-center">
          <Link
            to={buildCatalogSearchUrl({
              q: model.query,
              intent: model.intent,
              material: model.activeMaterial,
              standard: model.activeStandard,
            })}
            className="text-sm font-medium text-primary hover:underline"
          >
            {t("metadata.openCatalog")}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function MetadataSearchPanel({ model }: MetadataSearchPanelProps) {
  const { t } = useI18n();
  const allLabel = t("catalog.filters.all");
  const { pagination } = model;
  const base = {
    q: model.query,
    type: model.activeType,
    pack: model.activePackId,
    intent: model.intent,
    material: model.activeMaterial,
    standard: model.activeStandard,
    productType: model.activeProductType,
    auctionEligible: model.activeAuctionEligible,
  };
  const redirectTo = buildMetadataSearchUrl(base);
  const navigation = useNavigation();
  const isLoading =
    navigation.state === "loading" &&
    navigation.location?.pathname === "/metadata";
  const knowledgeHits = model.knowledgeHits ?? [];
  const packTitle = t("metadata.pack.title");
  const activePackName =
    model.packs.find((pack) => pack.id === model.activePackId)?.name ??
    packTitle;

  return (
    <Stack gap="md">
      <ProductPageHeader
        eyebrow={t("metadata.page.eyebrow")}
        title={t("metadata.page.title")}
        extra={
          model.intent === "ai-fallback" ? (
            <StatusChip status="warning">
              {t("catalog.badge.fallback")}
            </StatusChip>
          ) : null
        }
        description={t("metadata.page.lead")}
      />
      {model.facetWarning ? (
        <Callout tone="warning" role="status">
          {model.facetWarning}
        </Callout>
      ) : null}

      <Toolbar
        appearance="plain"
        className="flex-col items-stretch gap-stack-dense rounded-[var(--radius)] border border-border bg-card p-space-16"
      >
        <h2 className="text-type-14 font-medium text-foreground">
          {packTitle}
        </h2>
        <Form
          method="post"
          action={API_CONTEXT_PACK_SELECT}
          className="flex w-full flex-col gap-stack-dense sm:flex-row sm:items-end"
        >
          <input type="hidden" name="redirectTo" value={redirectTo} />
          <label className="flex flex-1 flex-col gap-space-4 text-sm">
            <span className="font-medium text-foreground">
              {t("metadata.pack.active")}
            </span>
            <Select
              name="packId"
              defaultValue={model.activePackId}
              className="w-full"
              aria-label={`${packTitle}: ${activePackName}`}
              options={model.packs.map((pack) => ({
                value: pack.id,
                label: pack.name,
              }))}
            />
          </label>
          <Button type="submit">{t("catalog.search.applyPack")}</Button>
        </Form>
      </Toolbar>

      <Toolbar
        appearance="plain"
        className="rounded-[var(--radius)] border border-border bg-card p-space-16"
      >
        <form
          method="get"
          className="flex w-full flex-col gap-stack-dense sm:flex-row"
        >
          <input type="hidden" name="pack" value={model.activePackId} />
          <HiddenFacetInputs model={model} />
          <Input
            name="q"
            defaultValue={model.query}
            placeholder={t("metadata.search.placeholder")}
            aria-label={t("metadata.search.aria")}
            className="flex-1"
          />
          <Button type="submit">{t("catalog.search.submit")}</Button>
        </form>
      </Toolbar>

      <MetadataKnowledgeHits
        hits={knowledgeHits}
        packId={model.activePackId}
        intent={model.intent}
        t={t}
      />

      <MetadataFacetFilters model={model} allLabel={allLabel} t={t} />

      <ProductResultsShell
        title={t("catalog.results")}
        description={buildResultsDescription(model, t)}
        isLoading={isLoading}
        isEmpty={model.results.length === 0}
        loadingLabel={t("results.loading")}
        skeletonRows={3}
        emptyMessage={
          knowledgeHits.length > 0
            ? t("metadata.knowledge.assetsEmpty")
            : t("metadata.empty")
        }
        emptyAction={
          <div className="flex flex-col items-center gap-space-8 sm:flex-row">
            {Boolean(model.activeMaterial) || Boolean(model.activeStandard) ? (
              <Link
                to={buildMetadataSearchUrl({
                  q: model.query,
                  type: model.activeType,
                  pack: model.activePackId,
                  intent: model.intent,
                })}
                className="text-sm font-medium text-primary hover:underline"
              >
                {t("catalog.results.clearFacets")}
              </Link>
            ) : null}
            <Link
              to={buildCatalogSearchUrl({
                q: model.query,
                type: model.activeType,
                intent: model.intent,
                material: model.activeMaterial,
                standard: model.activeStandard,
              })}
              className="text-sm font-medium text-primary hover:underline"
            >
              {t("metadata.tryCatalog")}
            </Link>
          </div>
        }
        pagination={
          <ResultsPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            prevHref={buildMetadataSearchUrl({
              ...base,
              page: pagination.page - 1,
            })}
            nextHref={buildMetadataSearchUrl({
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
                <Link
                  to={`/metadata/${row.id}?pack=${encodeURIComponent(model.activePackId)}`}
                  className={`${PRODUCT_TABLE_LINK_CLASS} inline-block whitespace-nowrap`}
                >
                  {row.name}
                </Link>
              ),
            },
            {
              key: "owner",
              header: t("catalog.col.owner"),
              accessor: (row) => (
                <span className="text-muted-foreground">
                  {row.owner || t("metadata.unassigned")}
                </span>
              ),
            },
            {
              key: "classification",
              header: t("catalog.col.class"),
              accessor: (row) => (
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
              ),
            },
            {
              key: "updatedAt",
              header: t("catalog.col.updated"),
              accessor: (row) => (
                <span className="font-mono text-type-12 text-muted-foreground">
                  {row.updatedAt ? row.updatedAt.slice(0, 10) : "—"}
                </span>
              ),
            },
            {
              key: "description",
              header: t("catalog.col.description"),
              accessor: (row) => (
                <span className="text-muted-foreground">{row.description}</span>
              ),
            },
            {
              key: "type",
              header: t("catalog.col.type"),
              align: "right",
              accessor: (row) => (
                <StatusChip status="info">{row.assetType}</StatusChip>
              ),
            },
          ]}
          rows={model.results}
          getRowKey={(row) => row.id}
        />
      </ProductResultsShell>
    </Stack>
  );
}
