import { Link } from "react-router";

import { Callout } from "~/components/ui/Callout";
import { PRODUCT_TABLE_LINK_CLASS } from "~/lib/experience-nav";
import { useI18n } from "~/shared/i18n/context";
import {
  buildCatalogSearchUrl,
  buildCrossPageContractAttrs,
} from "~/shared/navigation";

export type AiCatalogVerdictPanelProps = {
  verdict: "related_docs_only" | "restricted_found" | "empty";
  query: string;
  packId?: string;
  task?: string;
  assetId?: string;
  documentCount?: number;
};

export function AiCatalogVerdictPanel({
  verdict,
  query,
  packId,
  task,
  assetId,
  documentCount,
}: AiCatalogVerdictPanelProps) {
  const { t, locale } = useI18n();
  const contract = buildCrossPageContractAttrs({
    packId,
    assetId,
    purpose: "ai-qa",
    resultState: verdict,
  });
  const catalogHref = buildCatalogSearchUrl({
    q: query,
    pack: packId,
    task,
    intent: "manual",
  });

  if (verdict === "related_docs_only") {
    const headline =
      locale === "zh-TW"
        ? "只有相關文件"
        : "Related documentation only — no accessible data asset matched";
    return (
      <Callout
        tone="info"
        role="status"
        data-testid="ai-catalog-verdict-panel"
        {...contract}
      >
        <p className="font-medium text-foreground">{headline}</p>
        <p className="mt-space-4 text-type-14 text-muted-foreground">
          {t("chat.catalogVerdict.relatedDocsOnly.body", {
            query,
            count: String(documentCount ?? 0),
          })}
        </p>
        <p className="mt-space-8 text-type-14">
          <Link to={catalogHref} className={PRODUCT_TABLE_LINK_CLASS}>
            {t("chat.catalogVerdict.continueCatalog")}
          </Link>
        </p>
      </Callout>
    );
  }

  return (
    <Callout
      tone="warning"
      role="status"
      data-testid="ai-catalog-verdict-panel"
      {...contract}
    >
      <p className="font-medium text-foreground">
        {t(`chat.catalogVerdict.${verdict}.title`)}
      </p>
      <p className="mt-space-8 text-type-14">
        <Link to={catalogHref} className={PRODUCT_TABLE_LINK_CLASS}>
          {t("chat.catalogVerdict.continueCatalog")}
        </Link>
      </p>
    </Callout>
  );
}
