import { lazy, Suspense } from "react";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { isRouteErrorResponse, useRouteError } from "react-router";

import {
  ProductPageHeader,
  ProductPageShell,
} from "~/components/shared/product/ProductPageShell";
import { Button } from "~/components/ui/Button";
import { Skeleton } from "~/components/ui/Skeleton";
import { getLocale, getTranslations } from "~/shared/i18n";
import { useI18n } from "~/shared/i18n/context";
import { t } from "~/shared/i18n/server";
import {
  getCanonicalUrl,
  pageStructuredData,
  seoMetaFromLoader,
} from "~/shared/seo";

const InsightsPanel = lazy(async () => {
  const mod = await import("~/features/insights");
  return { default: mod.InsightsPanel };
});

function InsightsFallback() {
  const { t } = useI18n();
  return (
    <div role="status" className="space-y-space-16" aria-live="polite">
      <p className="text-type-14 text-muted-foreground">
        {t("insights.chart.loading")}
      </p>
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

const INSIGHTS_TITLE_KEY = "nav.insights";
const INSIGHTS_DESC_KEY = "insights.page.description";

export async function loader({ request }: LoaderFunctionArgs) {
  const locale = await getLocale(request);
  const translations = getTranslations(locale);
  const title = t(translations, INSIGHTS_TITLE_KEY);
  const description = t(translations, INSIGHTS_DESC_KEY);
  const canonical = getCanonicalUrl(request);
  return {
    title,
    description,
    canonical,
    locale: locale.replace("-", "_"),
    structuredData: pageStructuredData({
      canonical,
      title,
      description,
      locale,
      breadcrumbs: [
        { name: t(translations, "app.title"), path: "/" },
        { name: title, path: "/insights" },
      ],
    }),
  };
}

export const meta: MetaFunction<typeof loader> = ({ data }) =>
  seoMetaFromLoader(data, { type: "website" });

export default function InsightsIndexRoute() {
  const { t } = useI18n();
  return (
    <ProductPageShell current={t(INSIGHTS_TITLE_KEY)}>
      <ProductPageHeader
        title={t(INSIGHTS_TITLE_KEY)}
        description={t(INSIGHTS_DESC_KEY)}
      />
      <Suspense fallback={<InsightsFallback />}>
        <InsightsPanel />
      </Suspense>
    </ProductPageShell>
  );
}

export function ErrorBoundary() {
  const { t } = useI18n();
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : "Insights failed to render";

  return (
    <ProductPageShell current={t(INSIGHTS_TITLE_KEY)}>
      <ProductPageHeader
        title={t(INSIGHTS_TITLE_KEY)}
        description={t(INSIGHTS_DESC_KEY)}
      />
      <p className="text-type-14 text-muted-foreground" role="alert">
        {message}
      </p>
      <Button asChild variant="outline" size="sm" className="mt-space-16">
        <a href="/insights">{t("insights.error.retry")}</a>
      </Button>
    </ProductPageShell>
  );
}
