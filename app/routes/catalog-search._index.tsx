import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { Link, redirect, useLoaderData } from "react-router";

import { Button } from "~/components/ui/Button";
import { CatalogSearchPanel } from "~/features/catalogsearch";
import { ordersIntegrateAudienceRedirectPath } from "~/features/catalogsearch/catalog-journey";
import {
  getCatalogSearchViewModel,
  withEnterpriseCatalogState,
} from "~/features/catalogsearch/catalog-search.server";
import { parseCatalogSearchRequest } from "~/features/catalogsearch/catalog-search-request.server";
import { catalogTransparencyFromRequest } from "~/services/catalog-transparency.server";
import { parsePackIdFromRequest } from "~/services/context-pack.server";
import {
  isEmbedFriendlyRequest,
  resolveScopeClassificationsFromRequest,
} from "~/services/scope-param.server";
import { getLocale, getTranslations } from "~/shared/i18n";
import { useI18n } from "~/shared/i18n/context";
import { t } from "~/shared/i18n/server";
import {
  buildJsonLdBreadcrumbList,
  buildJsonLdWebPage,
  buildSeoMeta,
  getCanonicalUrl,
  getOrigin,
  getSeoFromLoader,
} from "~/shared/seo";
import { parseIndustryFacetsFromSearchParams } from "~/shared/utils/industry-facets-url.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const {
    query,
    type,
    page,
    intent,
    productId,
    plinthSource,
    eventSource,
    nxEventId,
    nxEventLocale,
    nxOfficialUrl,
    portalAudience,
    journeyTask,
    catalogExecution,
  } = parseCatalogSearchRequest(url.searchParams);
  const audienceRedirect = ordersIntegrateAudienceRedirectPath(
    request.url,
    journeyTask
  );
  if (audienceRedirect) throw redirect(audienceRedirect);
  const isNxPlaygroundShortcut =
    plinthSource === "nx-playground" && Boolean(eventSource?.trim());
  const { material, standard, productType, auctionEligible, facetWarning } =
    parseIndustryFacetsFromSearchParams(url.searchParams);
  const packId = parsePackIdFromRequest(request);
  const scopeClassifications = resolveScopeClassificationsFromRequest(request);
  const scopePublic =
    url.searchParams.get("scope")?.trim().toLowerCase() === "public";
  const plinthPublicBrowse =
    !isNxPlaygroundShortcut &&
    !query.trim() &&
    !productId &&
    plinthSource !== "nx-playground" &&
    packId === "metalcraft-studio" &&
    (scopePublic || isEmbedFriendlyRequest(request));
  const locale = await getLocale(request);
  const translations = getTranslations(locale);
  const origin = getOrigin(request);
  const canonical = getCanonicalUrl(request);
  const title = t(translations, "catalog-search.page.title");
  const description = t(translations, "catalog-search.page.description");
  const ogLocale = locale.replace("-", "_");
  const structuredData = [
    buildJsonLdWebPage(canonical, title, description, { inLanguage: locale }),
    buildJsonLdBreadcrumbList(origin, [
      { name: t(translations, "app.title"), path: "/" },
      { name: title, path: "/catalog-search" },
    ]),
  ];
  return {
    title,
    description,
    canonical,
    image: `${origin}/og-image.png`,
    locale: ogLocale,
    structuredData,
    transparency: catalogTransparencyFromRequest(request),
    model: {
      ...withEnterpriseCatalogState(
        getCatalogSearchViewModel(query, {
          type,
          page: Number.isFinite(page) ? page : 1,
          packId,
          intent,
          material,
          standard,
          productType,
          auctionEligible,
          facetWarning,
          scopeClassifications,
          plinthPublicBrowse,
          scopePublic: scopePublic || undefined,
          productId,
          plinthSource,
          eventSource,
          nxEventId,
          nxEventLocale,
          nxOfficialUrl,
          portalAudience,
          journeyTask,
          locale,
        }),
        {
          packId,
          scopeClassifications: scopeClassifications ?? [
            "public",
            "internal",
            "PII",
            "confidential",
          ],
        }
      ),
      journeyTask,
      portalAudience,
      catalogExecution,
    },
  };
}

export const meta: MetaFunction<typeof loader> = ({ data, location }) => {
  const seo = getSeoFromLoader(data);
  const metaTags = buildSeoMeta({
    title: seo.title,
    description: seo.description,
    canonical: seo.canonical,
    image: seo.image,
    locale: seo.locale,
    type: "website",
  });
  const filteredRobots =
    location.search.length > 0
      ? [{ name: "robots", content: "noindex, follow" as const }]
      : [];
  const jsonLdTags = seo.structuredData.map((obj) => ({
    "script:ld+json": obj,
  }));
  return [...metaTags, ...filteredRobots, ...jsonLdTags];
};

export default function CatalogSearchPage() {
  const { model, transparency } = useLoaderData<typeof loader>();
  return <CatalogSearchPanel model={model} transparency={transparency} />;
}

/**
 * Route-level error state (four-state completeness — visual-quality-plan A1).
 * Manual path stays available: reset link returns to the bare URL contract.
 */
export function ErrorBoundary() {
  const { t } = useI18n();
  return (
    <div className="border-destructive/30 bg-destructive/5 space-y-space-16 rounded-[var(--radius)] border p-space-32">
      <h1 className="text-type-18 font-medium text-destructive">
        {t("catalog.error.title")}
      </h1>
      <p className="text-type-14 text-muted-foreground">
        {t("catalog.error.body")}
      </p>
      <Button asChild>
        <Link to="/catalog-search">{t("catalog.error.retry")}</Link>
      </Button>
    </div>
  );
}
