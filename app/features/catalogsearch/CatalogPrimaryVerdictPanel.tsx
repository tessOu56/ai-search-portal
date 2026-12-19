import { Link } from "react-router";

import { Callout } from "~/components/ui/Callout";
import { PRODUCT_TABLE_LINK_CLASS } from "~/lib/experience-nav";

import type { CatalogPrimaryVerdict } from "./catalog-primary-verdict";
import type { CatalogSearchViewModel } from "./catalog-search.types";

type Translate = (key: string, vars?: Record<string, string>) => string;

function metadataAssetHref(assetId: string, packId?: string): string {
  const base = `/metadata/${assetId}`;
  if (!packId) return base;
  return `${base}?pack=${encodeURIComponent(packId)}`;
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
  if (verdict.kind === "accessible") {
    return (
      <p
        className="text-type-14 text-muted-foreground"
        data-testid="catalog-verdict-accessible"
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
            to={metadataAssetHref(verdict.assetId, model.packId)}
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
    <Callout tone="warning" role="status" data-testid="catalog-verdict-empty">
      <p className="font-medium text-foreground">
        {t("catalog.verdict.empty.title")}
      </p>
      <p className="mt-space-4 text-type-14 text-muted-foreground">
        {t("catalog.verdict.empty.body", { query: verdict.query })}
      </p>
    </Callout>
  );
}
