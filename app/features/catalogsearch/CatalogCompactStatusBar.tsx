import { useState } from "react";
import { Link } from "react-router";

import { Button } from "~/components/ui/Button";
import type { CatalogTransparencyContext } from "~/shared/governance/catalog-transparency";
import { useI18n } from "~/shared/i18n/context";
import { cn } from "~/shared/utils/cn";

import { buildCatalogCompactStatusView } from "./catalog-compact-status-view";
import type { CatalogSearchViewModel } from "./catalog-search.types";
import { CatalogCompactStatusSummary } from "./CatalogCompactStatusSummary";

type CatalogCompactStatusBarProps = {
  model: CatalogSearchViewModel;
  transparency?: CatalogTransparencyContext;
  className?: string;
};

function CatalogCompactRestrictedPolicyLinks({
  accessHref,
}: {
  accessHref: string;
}) {
  const { t } = useI18n();
  return (
    <p className="text-foreground">
      {t("transparency.catalog.policy.restricted")}{" "}
      <Link
        to={accessHref}
        className="font-medium text-primary hover:underline"
      >
        {t("transparency.catalog.policy.signIn")}
      </Link>
      {" · "}
      <Link
        to="/metadata/tbl-orders?pack=metalcraft-studio"
        className="font-medium text-primary hover:underline"
      >
        {t("transparency.catalog.policy.requestAccess")}
      </Link>
    </p>
  );
}

/**
 * Single above-the-fold identity + scope bar (replaces duplicate QueryScopeBar + CatalogScopeTransparency).
 */
export function CatalogCompactStatusBar({
  model,
  transparency,
  className,
}: CatalogCompactStatusBarProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const view = buildCatalogCompactStatusView(model, transparency, t);

  return (
    <div
      className={cn(
        "bg-muted/30 px-space-12 rounded-lg border border-border py-space-8 text-type-12 md:text-type-14",
        className
      )}
      data-testid="catalog-compact-status-bar"
    >
      <div className="flex flex-wrap items-center justify-between gap-space-8">
        <CatalogCompactStatusSummary
          scopeView={view.scopeView}
          visibleScope={view.visibleScope}
          dataPlaneLabel={view.dataPlaneLabel}
          packLabel={view.packLabel}
        />
        <Button
          type="button"
          size="sm"
          variant="ghost"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          data-testid="catalog-compact-status-toggle"
        >
          {open ? t("queryScope.hideDetail") : t("queryScope.showDetail")}
        </Button>
      </div>
      {open ? (
        <div
          className="mt-space-8 space-y-space-8 text-muted-foreground"
          data-testid="catalog-compact-status-detail"
        >
          <p>{view.scopeDescription}</p>
          {view.restricted ? (
            <CatalogCompactRestrictedPolicyLinks accessHref={view.accessHref} />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
