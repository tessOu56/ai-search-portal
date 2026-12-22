import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { useLoaderData } from "react-router";

import { CatalogSearchPanel } from "~/features/catalogsearch";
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
import { t } from "~/shared/i18n/server";
import { buildSeoMeta, getCanonicalUrl, getSeoFromLoader } from "~/shared/seo";
import { parseIndustryFacetsFromSearchParams } from "~/shared/utils/industry-facets-url.server";

/** Lightweight embed surface — no app chrome; safe for iframe from storefront / events. */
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
  const canonical = getCanonicalUrl(request);
  const title = t(translations, "embed.search.title");
  const description = t(translations, "embed.search.description");
  return {
    title,
    description,
    canonical,
    locale: locale.replace("-", "_"),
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

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  const seo = getSeoFromLoader(data);
  return [
    ...buildSeoMeta({
      title: seo.title,
      description: seo.description,
      canonical: seo.canonical,
      locale: seo.locale,
    }),
    { name: "robots", content: "noindex" },
  ];
};

export default function EmbedSearchRoute() {
  const { model, transparency } = useLoaderData<typeof loader>();
  return (
    <main className="min-h-dvh bg-background p-space-16">
      <CatalogSearchPanel model={model} transparency={transparency} />
    </main>
  );
}
