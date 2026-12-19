import { useEffect, useRef, useState } from "react";
import { Link, useNavigation } from "react-router";

import { ProductPageHeader } from "~/components/shared/product/ProductPageShell";
import { Badge } from "~/components/ui/Badge";
import { Button } from "~/components/ui/Button";
import { EmptyState } from "~/components/ui/EmptyState";
import { Input } from "~/components/ui/Input";
import { Stack } from "~/components/ui/Stack";
import { StatusChip } from "~/components/ui/StatusChip";
import { Toolbar } from "~/components/ui/Toolbar";
import { VirtualList } from "~/components/ui/VirtualList";
import { PRODUCT_TABLE_LINK_CLASS } from "~/lib/experience-nav";
import { useI18n } from "~/shared/i18n/context";

import type { CatalogApiRow } from "./catalog-search.types";
import { buildCatalogSearchUrl } from "./catalog-search-url";
import type { DictionaryModel } from "./dictionary.server";

const BASE_PATH = "/catalog-search/dictionary";
const ROW_HEIGHT = 44;
const LIST_HEIGHT = 560;
const TYPES = ["API", "Dataset"];

export type DictionaryPanelProps = {
  model: DictionaryModel;
};

function toggleVirtualUrl(model: DictionaryModel): string {
  const sp = new URLSearchParams();
  if (model.query) sp.set("q", model.query);
  if (model.activeType) sp.set("type", model.activeType);
  if (model.virtual) sp.set("virtual", "off");
  const qs = sp.toString();
  return qs ? `${BASE_PATH}?${qs}` : BASE_PATH;
}

function Row({ row }: { row: CatalogApiRow }) {
  return (
    <div
      role="row"
      data-row
      className="grid h-full grid-cols-[1fr_2fr_auto] items-center gap-space-8 border-b border-border bg-card px-space-16 text-sm"
    >
      <span role="cell" className="truncate font-medium text-foreground">
        {row.name}
      </span>
      <span role="cell" className="truncate text-muted-foreground">
        {row.description}
      </span>
      <span role="cell" className="justify-self-end">
        <Badge variant="outline">{row.itemType}</Badge>
      </span>
    </div>
  );
}

function DictionaryProgress({
  isNavigating,
  elapsedMs,
}: {
  isNavigating: boolean;
  elapsedMs: number | null;
}) {
  const { t } = useI18n();
  if (isNavigating) {
    return (
      <p
        className="text-type-14 text-muted-foreground"
        role="status"
        data-testid="dictionary-loading"
      >
        {t("dictionary.loading")}
      </p>
    );
  }
  if (elapsedMs == null) return null;
  return (
    <p
      className="text-type-12 text-muted-foreground"
      role="status"
      data-testid="dictionary-elapsed"
    >
      {elapsedMs} ms
    </p>
  );
}

function DictionaryToolbar({ model }: { model: DictionaryModel }) {
  const { t } = useI18n();
  return (
    <Toolbar
      appearance="plain"
      className="flex-col items-stretch gap-stack-dense rounded-[var(--radius)] border border-border bg-card p-space-16 sm:items-stretch"
    >
      <form
        method="get"
        className="flex w-full flex-col gap-stack-dense sm:flex-row"
      >
        {model.activeType ? (
          <input type="hidden" name="type" value={model.activeType} />
        ) : null}
        {!model.virtual ? (
          <input type="hidden" name="virtual" value="off" />
        ) : null}
        <Input
          name="q"
          defaultValue={model.query}
          placeholder={t("dictionary.search.placeholder")}
          aria-label={t("dictionary.search.aria")}
          className="flex-1"
        />
        <Button type="submit">{t("catalog.search.submit")}</Button>
      </form>
      <div className="flex flex-wrap gap-space-4">
        <Button
          asChild
          size="sm"
          variant={!model.activeType ? "default" : "outline"}
        >
          <Link
            to={buildCatalogSearchUrl({ q: model.query }, BASE_PATH)}
            aria-current={!model.activeType ? "true" : undefined}
          >
            {t("catalog.filters.all")}
          </Link>
        </Button>
        {TYPES.map((type) => (
          <Button
            asChild
            key={type}
            size="sm"
            variant={model.activeType === type ? "default" : "outline"}
          >
            <Link
              to={buildCatalogSearchUrl({ q: model.query, type }, BASE_PATH)}
              aria-current={model.activeType === type ? "true" : undefined}
            >
              {type}
            </Link>
          </Button>
        ))}
      </div>
    </Toolbar>
  );
}

function DictionaryResults({ model }: { model: DictionaryModel }) {
  const { t } = useI18n();
  const matching = model.query
    ? ` ${t("catalog.results.matching", { query: model.query })}`
    : "";
  const typeSuffix = model.activeType ? ` · type=${model.activeType}` : "";

  return (
    <section
      className="space-y-stack-dense"
      aria-label={t("dictionary.results")}
    >
      <p
        className="text-type-14 text-muted-foreground"
        data-testid="dictionary-count"
      >
        {t("dictionary.rows", { count: model.total.toLocaleString() })}
        {matching}
        {typeSuffix}
      </p>
      {model.total === 0 ? (
        <EmptyState title={t("dictionary.empty")} />
      ) : (
        <div
          role="table"
          aria-label={t("dictionary.results")}
          aria-rowcount={model.total}
          className="overflow-hidden rounded-[var(--radius)] border border-border"
        >
          <div
            role="row"
            className="grid grid-cols-[1fr_2fr_auto] border-b border-border bg-card px-space-16 py-stack-dense text-xs font-medium tracking-wide text-muted-foreground"
          >
            <span role="columnheader">{t("catalog.col.name")}</span>
            <span role="columnheader">{t("catalog.col.description")}</span>
            <span role="columnheader" className="text-right">
              {t("catalog.col.type")}
            </span>
          </div>
          {model.virtual ? (
            <VirtualList
              items={model.results}
              height={LIST_HEIGHT}
              estimateSize={ROW_HEIGHT}
              overscan={10}
              getItemKey={(row) => row.id}
              renderItem={(row) => <Row row={row} />}
              data-testid="virtual-scroll"
            />
          ) : (
            <div
              data-testid="naive-scroll"
              className="overflow-y-auto"
              style={{ height: LIST_HEIGHT }}
            >
              {model.results.map((row) => (
                <div key={row.id} style={{ height: ROW_HEIGHT }}>
                  <Row row={row} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/**
 * Virtualized dictionary over a 10k-row fixture.
 * `?virtual=off` renders the naive full list so before/after can be measured.
 */
export function DictionaryPanel({ model }: DictionaryPanelProps) {
  const { t } = useI18n();
  const navigation = useNavigation();
  const isNavigating =
    navigation.state === "loading" &&
    (navigation.location?.pathname ?? "").includes(BASE_PATH);
  const [elapsedMs, setElapsedMs] = useState<number | null>(null);
  const loadStarted = useRef<number | null>(null);

  useEffect(() => {
    if (isNavigating) {
      loadStarted.current = performance.now();
      setElapsedMs(null);
      return;
    }
    if (loadStarted.current != null) {
      setElapsedMs(Math.round(performance.now() - loadStarted.current));
      loadStarted.current = null;
    }
  }, [isNavigating, model.virtual, model.total]);

  return (
    <Stack gap="lg" aria-busy={isNavigating || undefined}>
      <ProductPageHeader
        title={t("nav.catalog-dictionary")}
        extra={
          <StatusChip status={model.virtual ? "info" : "neutral"}>
            {model.virtual
              ? t("dictionary.chip.fast")
              : t("dictionary.chip.full")}
          </StatusChip>
        }
        description={
          <>
            {t("dictionary.lead", {
              count: model.totalUnfiltered.toLocaleString(),
            })}{" "}
            <Link
              to={toggleVirtualUrl(model)}
              className={PRODUCT_TABLE_LINK_CLASS}
              data-testid="virtual-toggle"
              aria-busy={isNavigating || undefined}
            >
              {model.virtual
                ? t("dictionary.compareFull")
                : t("dictionary.backFast")}
            </Link>
            .
          </>
        }
      />

      <DictionaryProgress isNavigating={isNavigating} elapsedMs={elapsedMs} />
      <DictionaryToolbar model={model} />
      <DictionaryResults model={model} />
    </Stack>
  );
}
