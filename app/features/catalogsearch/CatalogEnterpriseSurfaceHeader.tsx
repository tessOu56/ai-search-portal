import { Link } from "react-router";

import { ProductPageHeader } from "~/components/shared/product/ProductPageShell";
import { StatusChip } from "~/components/ui/StatusChip";

import type { CatalogSearchViewModel } from "./catalog-search.types";

type Translate = (key: string, vars?: Record<string, string>) => string;

export function CatalogEnterpriseSurfaceHeader({
  model,
  t,
}: {
  model: CatalogSearchViewModel;
  t: Translate;
}) {
  return (
    <ProductPageHeader
      eyebrow={t("catalog.page.eyebrow")}
      title={t("catalog-search.page.title")}
      extra={
        model.intent === "ai-fallback" ? (
          <StatusChip status="warning">
            {t("catalog.badge.fallback")}
          </StatusChip>
        ) : null
      }
      description={
        <Link
          to="/catalog-search/dictionary"
          className="text-primary underline underline-offset-4"
        >
          {t("catalog.page.dictionaryLink")}
        </Link>
      }
    />
  );
}
