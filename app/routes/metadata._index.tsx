import type {
  KnowledgeMaterial,
  KnowledgeProductType,
} from "@ai-search-portal/contracts";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { Link, useLoaderData } from "react-router";

import { Button } from "~/components/ui/Button";
import { MetadataSearchPanel } from "~/features/metadata";
import { loadMetadataKnowledgeHits } from "~/features/metadata/metadata-knowledge.server";
import type { MetadataSearchIntent } from "~/features/metadata/MetadataSearchPanel";
import {
  listContextPacks,
  parsePackIdFromRequest,
  resolveContentRoot,
} from "~/services/context-pack.server";
import {
  getMetadataAsset,
  listMetadataAssets,
} from "~/services/metadata.server";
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
import { localizedAssetName } from "~/shared/utils/localized-asset-name";

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const query = url.searchParams.get("q") ?? "";
  const type = url.searchParams.get("type") ?? undefined;
  const page = Number(url.searchParams.get("page") ?? "1");
  const intentParam = url.searchParams.get("intent");
  const intent: MetadataSearchIntent | undefined =
    intentParam === "ai-fallback" || intentParam === "manual"
      ? intentParam
      : undefined;
  // Loaders trust URL only — inference is applied when AiFallback writes links.
  const { material, standard, productType, auctionEligible, facetWarning } =
    parseIndustryFacetsFromSearchParams(url.searchParams);
  const packId = parsePackIdFromRequest(request);
  const locale = await getLocale(request);
  const translations = getTranslations(locale);
  const origin = getOrigin(request);
  const canonical = getCanonicalUrl(request);
  const title = t(translations, "metadata.page.title");
  const description = t(translations, "metadata.page.description");
  const ogLocale = locale.replace("-", "_");
  const result = listMetadataAssets({
    q: query,
    type,
    page: Number.isFinite(page) ? page : 1,
    packId,
  });
  const trimmedQuery = query.trim();
  const knowledgeHits = loadMetadataKnowledgeHits({
    query: trimmedQuery,
    packId,
    material: material as KnowledgeMaterial | undefined,
    standard,
    productType: productType as KnowledgeProductType | undefined,
    auctionEligible,
  });
  const structuredData = [
    buildJsonLdWebPage(canonical, title, description, { inLanguage: locale }),
    buildJsonLdBreadcrumbList(origin, [
      { name: t(translations, "app.title"), path: "/" },
      { name: title, path: "/metadata" },
    ]),
  ];
  return {
    title,
    description,
    canonical,
    image: `${origin}/og-image.png`,
    locale: ogLocale,
    structuredData,
    model: {
      query: trimmedQuery,
      activeType: type,
      activePackId: packId,
      intent,
      activeMaterial: material,
      activeStandard: standard,
      activeProductType: productType,
      activeAuctionEligible: auctionEligible,
      facetWarning,
      packs: listContextPacks(resolveContentRoot()),
      results: result.data.map((asset) => ({
        ...asset,
        name: localizedAssetName(
          {
            name: asset.name,
            aggregateCatalogProfile: getMetadataAsset(asset.id, packId)
              ?.aggregateCatalogProfile,
          },
          locale
        ),
      })),
      knowledgeHits: knowledgeHits.map((hit) => ({
        ...hit,
        relatedAssets: hit.relatedAssets.map((asset) => ({
          ...asset,
          name: localizedAssetName(
            {
              name: asset.name,
              aggregateCatalogProfile: getMetadataAsset(asset.id, packId)
                ?.aggregateCatalogProfile,
            },
            locale
          ),
        })),
      })),
      pagination: result.pagination,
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

export default function MetadataIndexPage() {
  const { model } = useLoaderData<typeof loader>();
  return <MetadataSearchPanel model={model} />;
}

export function ErrorBoundary() {
  const { t } = useI18n();
  return (
    <div className="border-destructive/30 bg-destructive/5 space-y-space-16 rounded-[var(--radius)] border p-space-32">
      <h1 className="text-type-18 font-medium text-destructive">
        {t("metadata.error.title")}
      </h1>
      <p className="text-type-14 text-muted-foreground">
        {t("metadata.error.body")}
      </p>
      <Button asChild>
        <Link to="/metadata">{t("metadata.error.retry")}</Link>
      </Button>
    </div>
  );
}
