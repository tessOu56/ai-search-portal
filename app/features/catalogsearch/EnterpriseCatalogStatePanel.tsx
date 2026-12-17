import { Link } from "react-router";

import { Button } from "~/components/ui/Button";
import { Callout } from "~/components/ui/Callout";
import { PRODUCT_TABLE_LINK_CLASS } from "~/lib/experience-nav";

import type { CatalogSearchViewModel } from "./catalog-search.types";
import { buildCatalogSearchUrl } from "./catalog-search-url";
import type { EnterpriseCatalogState } from "./enterprise-catalog-state";

type Translate = (key: string, vars?: Record<string, string>) => string;

function metadataAssetHref(assetId: string, packId?: string): string {
  const base = `/metadata/${assetId}`;
  if (!packId) return base;
  const packQuery = encodeURIComponent(packId);
  return `${base}?pack=${packQuery}`;
}

export function EnterpriseCatalogStatePanel({
  state,
  model,
  t,
}: {
  state: EnterpriseCatalogState;
  model: CatalogSearchViewModel;
  t: Translate;
}) {
  const scopeLabel = (model.scopeClassifications ?? ["public"]).join(", ");

  if (state.kind === "asset_not_found") {
    return (
      <Callout
        tone="warning"
        role="status"
        data-testid="catalog-enterprise-state-asset-not-found"
      >
        <p className="font-medium text-foreground">
          {t("catalog.enterprise.assetNotFound.title")}
        </p>
        <p className="mt-space-4 text-type-14 text-muted-foreground">
          {t("catalog.enterprise.assetNotFound.body", {
            query: state.query,
            scope: scopeLabel,
          })}
        </p>
        <ul className="mt-space-8 list-disc space-y-space-4 pl-space-16 text-type-14">
          <li>{t("catalog.enterprise.assetNotFound.suggest.refine")}</li>
          <li>{t("catalog.enterprise.assetNotFound.suggest.type")}</li>
        </ul>
        <p className="mt-space-8">
          <Button asChild variant="outline" size="sm">
            <Link
              to={buildCatalogSearchUrl({
                q: "",
                pack: model.packId,
                scope: model.scopePublic ? "public" : undefined,
              })}
            >
              {t("catalog.enterprise.assetNotFound.action.browse")}
            </Link>
          </Button>
        </p>
      </Callout>
    );
  }

  if (state.kind === "related_documentation") {
    return (
      <Callout
        tone="info"
        role="status"
        data-testid="catalog-enterprise-state-related-documentation"
      >
        <p className="font-medium text-foreground">
          {t("catalog.enterprise.relatedDocs.title")}
        </p>
        <p className="mt-space-4 text-type-14 text-muted-foreground">
          {t("catalog.enterprise.relatedDocs.body", {
            query: state.query,
            count: String(state.documentCount),
          })}
        </p>
        <p className="mt-space-4 text-type-14 text-muted-foreground">
          {t("catalog.enterprise.relatedDocs.separate")}
        </p>
      </Callout>
    );
  }

  if (state.kind === "access_restricted") {
    const loginNext = buildCatalogSearchUrl({
      q: model.query,
      pack: model.packId,
    });
    return (
      <Callout
        tone="warning"
        role="status"
        data-testid="catalog-enterprise-state-access-restricted"
      >
        <p className="font-medium text-foreground">
          {t("catalog.enterprise.accessRestricted.title")}
        </p>
        <p className="mt-space-4 text-type-14 text-muted-foreground">
          {t("catalog.enterprise.accessRestricted.body", {
            asset: state.asset.name,
            classification: state.requiredClassification,
            role: state.requiredSignedInRole,
          })}
        </p>
        <p className="mt-space-4 text-type-14">
          <Link
            to={metadataAssetHref(state.asset.id, model.packId)}
            className={PRODUCT_TABLE_LINK_CLASS}
          >
            {t("catalog.enterprise.accessRestricted.action.metadata")}
          </Link>
          {" · "}
          <Link to={`/login?next=${encodeURIComponent(loginNext)}`}>
            {t("catalog.enterprise.accessRestricted.action.signIn")}
          </Link>
        </p>
      </Callout>
    );
  }

  return (
    <Callout
      tone="info"
      role="status"
      data-testid="catalog-enterprise-state-product-scope"
    >
      <p className="font-medium text-foreground">
        {t("catalog.enterprise.productScope.title")}
      </p>
      <p className="mt-space-4 text-type-14 text-muted-foreground">
        {t("catalog.enterprise.productScope.body", {
          asset: state.catalogAssetName,
        })}
      </p>
      <p className="mt-space-4 text-type-14 text-muted-foreground">
        {t("catalog.enterprise.productScope.boundary")}
      </p>
      <p className="mt-space-8 text-type-14">
        <Link
          to={metadataAssetHref(state.catalogAssetId, model.packId)}
          className={PRODUCT_TABLE_LINK_CLASS}
        >
          {t("catalog.enterprise.productScope.action.catalog")}
        </Link>
      </p>
    </Callout>
  );
}
