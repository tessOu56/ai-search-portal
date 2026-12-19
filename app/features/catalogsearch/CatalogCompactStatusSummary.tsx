import type { QueryScopeView } from "~/shared/governance/query-scope";
import { useI18n } from "~/shared/i18n/context";

export function CatalogCompactStatusSummary({
  scopeView,
  visibleScope,
  dataPlaneLabel,
  packLabel,
}: {
  scopeView: QueryScopeView;
  visibleScope: string;
  dataPlaneLabel: string;
  packLabel: string;
}) {
  const { t } = useI18n();
  return (
    <p className="min-w-0 text-muted-foreground">
      <span className="font-medium text-foreground">
        {t("queryScope.currentIdentity")}:
      </span>{" "}
      {scopeView.identityLabel}
      {" · "}
      <span className="font-medium text-foreground">
        {t("transparency.catalog.visible")}:
      </span>{" "}
      {visibleScope}
      {" · "}
      <span className="font-medium text-foreground">
        {t("transparency.chat.agent")}:
      </span>{" "}
      {dataPlaneLabel}
      <span className="text-muted-foreground/80 text-type-12">
        {" "}
        · {t("catalog.compactStatus.pack")}: {packLabel}
      </span>
    </p>
  );
}
