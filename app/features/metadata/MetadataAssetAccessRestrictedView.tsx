import { Link, useSearchParams } from "react-router";

import { Button } from "~/components/ui/Button";
import { Callout } from "~/components/ui/Callout";
import { Panel } from "~/components/ui/Panel";
import type { MetadataAssetSummaryContract } from "~/shared/contracts";
import { useI18n } from "~/shared/i18n/context";
import { buildReturnToCatalogHref } from "~/shared/navigation";

function metadataPackHref(assetId: string, packId?: string): string {
  const base = `/metadata/${assetId}`;
  if (!packId) return base;
  return `${base}?pack=${encodeURIComponent(packId)}`;
}

export type MetadataAssetAccessRestrictedProps = {
  asset: MetadataAssetSummaryContract;
  packId?: string;
  scopeClassifications: readonly string[];
};

export function MetadataAssetAccessRestrictedView({
  asset,
  packId,
  scopeClassifications,
}: MetadataAssetAccessRestrictedProps) {
  const { t } = useI18n();
  const [searchParams] = useSearchParams();
  const loginNext = metadataPackHref(asset.id, packId);
  const catalogHref = buildReturnToCatalogHref(searchParams, packId);

  return (
    <div
      className="space-y-space-32"
      data-testid="metadata-access-restricted"
    >
      <Callout tone="warning" role="status">
        <p className="font-medium text-foreground">
          {t("metadata.asset.accessRestricted.title")}
        </p>
        <p
          className="mt-space-4 text-type-14 text-muted-foreground"
          data-testid="metadata-access-restricted-body"
        >
          {t("metadata.asset.accessRestricted.body", {
            asset: asset.name,
            classification: asset.classification,
            scope: scopeClassifications.join(", "),
          })}
        </p>
      </Callout>
      <Panel className="p-space-32">
        <h1 className="font-display text-type-32 font-medium text-foreground">
          {asset.name}
        </h1>
        <p className="mt-space-8 max-w-2xl text-type-16 text-muted-foreground">
          {asset.description}
        </p>
        <p className="mt-space-16 text-type-14 text-foreground">
          {t("metadata.asset.accessRestricted.requiredRole")}
        </p>
        <div className="mt-space-16 flex flex-wrap gap-space-8">
          <Button asChild>
            <Link to={`/login?next=${encodeURIComponent(loginNext)}`}>
              {t("metadata.asset.accessRestricted.signIn")}
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to={catalogHref} data-testid="metadata-back-to-catalog">
              {t("metadata.asset.accessRestricted.backToCatalog")}
            </Link>
          </Button>
        </div>
      </Panel>
    </div>
  );
}
