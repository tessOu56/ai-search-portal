import { Link } from "react-router";

import { Callout } from "~/components/ui/Callout";
import { PRODUCT_TABLE_LINK_CLASS } from "~/lib/experience-nav";
import {
  buildCrossPageContractAttrs,
  buildMetadataDetailHrefFromCatalog,
} from "~/shared/navigation";

import type { CatalogPrimaryVerdict } from "./catalog-primary-verdict";
import type { CatalogSearchViewModel } from "./catalog-search.types";

type Translate = (key: string, vars?: Record<string, string>) => string;

function metadataAssetHref(
  assetId: string,
  model: CatalogSearchViewModel
): string {
  return buildMetadataDetailHrefFromCatalog(assetId, {
    q: model.query,
    type: model.activeType,
    pack: model.packId,
    scope: model.scopePublic ? "public" : undefined,
    page: model.pagination.page,
    task: model.journeyTask,
    audience: model.portalAudience,
  });
}

export function CatalogPrimaryVerdictPanel({
  verdict,
  model,
  t,
}: {
  verdict: CatalogPrimaryVerdict;
  model: CatalogSearchViewModel;
  t: Translate;
}) {
  const contract = buildCrossPageContractAttrs({
    packId: model.packId,
    assetId: verdict.kind === "restricted_found" ? verdict.assetId : undefined,
    purpose: "catalog-search",
    resultState: verdict.kind,
  });

  if (verdict.kind === "accessible") {
    return (
      <p
        className="text-type-14 text-muted-foreground"
        data-testid="catalog-verdict-accessible"
        {...contract}
        role="status"
      >
        {t("catalog.verdict.accessible", {
          count: String(verdict.usableCount),
        })}
      </p>
    );
  }

  if (verdict.kind === "restricted_found") {
    return (
      <Callout
        tone="warning"
        role="status"
        data-testid="catalog-verdict-restricted-found"
        {...contract}
      >
        <p className="font-medium text-foreground">
          {t("catalog.verdict.restrictedFound.title", {
            count: String(verdict.restrictedCount),
          })}
        </p>
        <p className="mt-space-4 text-type-14 text-muted-foreground">
          {t("catalog.verdict.restrictedFound.body", {
            asset: verdict.headlineAssetName,
          })}
        </p>
        <p className="mt-space-8 text-type-14">
          <Link
            to={metadataAssetHref(verdict.assetId, model)}
            className={PRODUCT_TABLE_LINK_CLASS}
          >
            {t("catalog.verdict.restrictedFound.next")}
          </Link>
        </p>
      </Callout>
    );
  }

  if (verdict.kind === "related_docs_only") {
    return (
      <Callout
        tone="info"
        role="status"
        data-testid="catalog-verdict-related-docs-only"
        {...contract}
      >
        <p className="font-medium text-foreground">
          {t("catalog.verdict.relatedDocsOnly.title")}
        </p>
        <p className="mt-space-4 text-type-14 text-muted-foreground">
          {t("catalog.verdict.relatedDocsOnly.body", {
            query: verdict.query,
            count: String(verdict.documentCount),
          })}
        </p>
      </Callout>
    );
  }

  return (
    <Callout
      tone="warning"
      role="status"
      data-testid="catalog-verdict-empty"
      {...contract}
    >
      <p className="font-medium text-foreground">
        {t("catalog.verdict.empty.title")}
      </p>
      <p className="mt-space-4 text-type-14 text-muted-foreground">
        {t("catalog.verdict.empty.body", { query: verdict.query })}
      </p>
    </Callout>
  );
}
