import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { Link, useLoaderData } from "react-router";

import { ProductPageHeader } from "~/components/shared/product/ProductPageShell";
import { DataTable } from "~/components/ui/DataTable";
import { EmptyState } from "~/components/ui/EmptyState";
import { Stack } from "~/components/ui/Stack";
import { getAllRecipes } from "~/features/recipe/recipe.server";
import { PRODUCT_TABLE_LINK_CLASS } from "~/lib/experience-nav";
import { ensureSeeded } from "~/services/seed.server";
import { localizeRecipe } from "~/shared/food-catalog-locale";
import { getLocale, getTranslations } from "~/shared/i18n";
import { useI18n } from "~/shared/i18n/context";
import { t } from "~/shared/i18n/server";
import {
  getCanonicalUrl,
  pageStructuredData,
  seoMetaFromLoader,
} from "~/shared/seo";

export async function loader({ request }: LoaderFunctionArgs) {
  await ensureSeeded();
  const locale = await getLocale(request);
  const translations = getTranslations(locale);
  const title = t(translations, "recipes.page.title");
  const description = t(translations, "recipes.page.description");
  const canonical = getCanonicalUrl(request);
  return {
    recipes: getAllRecipes().map((recipe) => localizeRecipe(recipe, locale)),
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
        { name: title, path: "/recipes" },
      ],
    }),
  };
}

export const meta: MetaFunction<typeof loader> = ({ data }) =>
  seoMetaFromLoader(data, {
    defaults: {
      title: "Recipes",
      description: "Demo recipe catalog.",
    },
    type: "website",
  });

export default function RecipesIndexPage() {
  const { recipes } = useLoaderData<typeof loader>();
  const { t } = useI18n();
  return (
    <Stack gap="lg">
      <ProductPageHeader
        title={t("nav.recipes")}
        description={t("recipes.page.lead")}
      />
      {recipes.length === 0 ? (
        <EmptyState title={t("recipes.empty")} />
      ) : (
        <div className="overflow-x-auto">
          <DataTable
            columns={[
              {
                key: "title",
                header: t("recipes.col.title"),
                accessor: (row) => (
                  <Link
                    to={`/recipes/${row.id}`}
                    className={PRODUCT_TABLE_LINK_CLASS}
                  >
                    {row.title}
                  </Link>
                ),
              },
              {
                key: "description",
                header: t("recipes.col.description"),
                accessor: (row) => (
                  <span className="text-muted-foreground">
                    {row.description ?? t("recipes.noDescription")}
                  </span>
                ),
              },
              {
                key: "dish",
                header: t("recipes.col.dish"),
                accessor: (row) => (
                  <span className="text-muted-foreground">{row.dishName}</span>
                ),
              },
            ]}
            rows={recipes}
            getRowKey={(row) => row.id}
          />
        </div>
      )}
    </Stack>
  );
}
