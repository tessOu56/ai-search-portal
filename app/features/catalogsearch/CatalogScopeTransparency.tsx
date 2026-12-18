import { useState } from "react";
import { Link } from "react-router";

import { Button } from "~/components/ui/Button";
import type { CatalogTransparencyContext } from "~/shared/governance/catalog-transparency";
import { resolveQueryScope } from "~/shared/governance/query-scope";
import { useI18n } from "~/shared/i18n/context";
import { cn } from "~/shared/utils/cn";

import type { CatalogSearchViewModel } from "./catalog-search.types";

type CatalogScopeTransparencyProps = {
  model: CatalogSearchViewModel;
  transparency?: CatalogTransparencyContext;
  className?: string;
};

export function CatalogScopeTransparency({
  model,
  transparency,
  className,
}: CatalogScopeTransparencyProps) {
  const { t } = useI18n();
  const context =
    transparency ??
    ({
      mode: model.scopePublic ? "anonymous" : "signed_in",
      authRole: null,
      opaRole: null,
      agentDataPlane: "offline_pack",
    } satisfies CatalogTransparencyContext);
  const [open, setOpen] = useState(false);

  const principal =
    context.mode === "signed_in" && context.authRole && context.opaRole
      ? {
          id: "session",
          authRole: context.authRole,
          opaRole: context.opaRole as "analyst" | "data_admin" | "engineer",
        }
      : null;
  const scopeView = resolveQueryScope(principal, t);
  const visibleScope = (model.scopeClassifications ?? ["public"]).join(", ");
  const dataPlane = context.agentDataPlane;
  const dataPlaneLabel =
    dataPlane === "live_llm"
      ? t("transparency.dataPlane.liveLlm")
      : t("transparency.dataPlane.offlinePack");

  const restricted = model.enterpriseCatalogState?.kind === "access_restricted";
  const accessHref =
    model.query.trim() && model.packId
      ? `/login?next=${encodeURIComponent(
          `/catalog-search?q=${encodeURIComponent(model.query)}&pack=${encodeURIComponent(model.packId)}`
        )}`
      : "/login?next=%2Fcatalog-search";

  return (
    <div
      className={cn(
        "bg-muted/30 px-space-12 rounded-lg border border-border py-space-8 text-type-12 md:text-type-14",
        className
      )}
      data-testid="catalog-scope-transparency"
    >
      <div className="flex flex-wrap items-center justify-between gap-space-8">
        <p className="text-muted-foreground">
          <span className="font-medium text-foreground">
            {t("transparency.catalog.mode")}:
          </span>{" "}
          {dataPlaneLabel}
          {" · "}
          <span className="font-medium text-foreground">
            {t("transparency.catalog.visible")}:
          </span>{" "}
          {visibleScope}
          <>
            {" · "}
            <span className="font-medium text-foreground">
              {t("queryScope.currentIdentity")}:
            </span>{" "}
            {scopeView.identityLabel}
          </>
        </p>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          data-testid="catalog-scope-transparency-toggle"
        >
          {open ? t("queryScope.hideDetail") : t("queryScope.showDetail")}
        </Button>
      </div>
      {open ? (
        <div
          className="mt-space-8 space-y-space-8 text-muted-foreground"
          data-testid="catalog-scope-transparency-detail"
        >
          <p>
            {model.scopePublic
              ? t("transparency.catalog.desc.publicUrl")
              : t(scopeView.descriptionKey)}
          </p>
          {restricted ? (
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
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
