import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { useLoaderData } from "react-router";

import { CatalogSearchPanel } from "~/features/catalogsearch";
import {
  getCatalogSearchViewModel,
  withEnterpriseCatalogState,
} from "~/features/catalogsearch/catalog-search.server";
import type { CatalogSearchIntent } from "~/features/catalogsearch/catalog-search.types";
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
  const query = url.searchParams.get("q") ?? "";
  const type = url.searchParams.get("type") ?? undefined;
  const { material, standard, productType, auctionEligible, facetWarning } =
    parseIndustryFacetsFromSearchParams(url.searchParams);
  const page = Number(url.searchParams.get("page") ?? "1");
  const intentParam = url.searchParams.get("intent");
  const intent: CatalogSearchIntent | undefined =
    intentParam === "ai-fallback" || intentParam === "manual"
      ? intentParam
      : undefined;
  const packId = parsePackIdFromRequest(request);
  const scopeClassifications = resolveScopeClassificationsFromRequest(request);
  const scopePublic =
    url.searchParams.get("scope")?.trim().toLowerCase() === "public";
  const plinthPublicBrowse =
    !query.trim() &&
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
    model: withEnterpriseCatalogState(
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
