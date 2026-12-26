import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { Link, useLoaderData } from "react-router";

import { ProductPageHeader } from "~/components/shared/product/ProductPageShell";
import { Button } from "~/components/ui/Button";
import { EmptyState } from "~/components/ui/EmptyState";
import { Panel } from "~/components/ui/Panel";
import { Stack } from "~/components/ui/Stack";
import { StatusChip } from "~/components/ui/StatusChip";
import { getDish } from "~/features/dish/dish.server";
import { getRecipesByDishId } from "~/features/recipe/recipe.server";
import { getVendorsByDishId } from "~/features/vendor/vendor.server";
import { PRODUCT_TABLE_LINK_CLASS } from "~/lib/experience-nav";
import { ensureSeeded } from "~/services/seed.server";
import {
  localizeDish,
  localizeRecipe,
  localizeVendor,
} from "~/shared/food-catalog-locale";
import { getLocale, getTranslations } from "~/shared/i18n";
import { useI18n } from "~/shared/i18n/context";
import { t } from "~/shared/i18n/server";
import {
  getCanonicalUrl,
  pageStructuredData,
  seoMetaFromLoader,
} from "~/shared/seo";

export async function loader({ request, params }: LoaderFunctionArgs) {
  await ensureSeeded();
  const dishId = params.dishId;
  if (!dishId) throw new Response("Missing dishId", { status: 400 });
  const dish = getDish(dishId);
  if (!dish) throw new Response("Dish not found", { status: 404 });
  const locale = await getLocale(request);
  const translations = getTranslations(locale);
  const localizedDish = localizeDish(dish, locale);
  const title = localizedDish.name;
  const description =
    localizedDish.description ?? t(translations, "dishes.page.description");
  const canonical = getCanonicalUrl(request);
  return {
    dish: localizedDish,
    recipes: getRecipesByDishId(dishId).map((recipe) =>
      localizeRecipe(recipe, locale)
    ),
    vendors: getVendorsByDishId(dishId).map((vendor) =>
      localizeVendor(vendor, locale)
    ),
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
        { name: t(translations, "dishes.page.title"), path: "/dishes" },
        { name: title, path: `/dishes/${dishId}` },
      ],
    }),
  };
}

export const meta: MetaFunction<typeof loader> = ({ data }) =>
  seoMetaFromLoader(data, {
    defaults: {
      title: "Dish",
      description: "Demo dish detail.",
    },
    type: "article",
  });

export default function DishDetailPage() {
  const { dish, recipes, vendors } = useLoaderData<typeof loader>();
  const { t } = useI18n();
  return (
    <Stack gap="lg">
      <ProductPageHeader
        title={dish.name}
        description={dish.description ?? t("dishes.noDescription")}
      />

      <Panel>
        <h2 className="mb-3 text-type-16 font-semibold">
          {t("dishes.properties")}
        </h2>
        <div className="flex flex-wrap gap-space-8">
          {dish.properties.map((prop) => (
            <StatusChip key={prop} status="info">
              {prop}
            </StatusChip>
          ))}
        </div>
      </Panel>

      <Panel>
        <h2 className="mb-3 text-type-16 font-semibold">
          {t("dishes.ingredients")}
        </h2>
        {dish.ingredients.length === 0 ? (
          <EmptyState density="inline" title={t("dishes.empty.ingredients")} />
        ) : (
          <ul className="space-y-2 text-sm text-muted-foreground">
            {dish.ingredients.map((usage) => (
              <li key={usage.ingredientId}>
                {usage.ingredientName} · {usage.amount}
                {usage.unit}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel>
        <h2 className="mb-3 text-type-16 font-semibold">
          {t("dishes.relatedRecipes")}
        </h2>
        {recipes.length === 0 ? (
          <EmptyState density="inline" title={t("dishes.empty.recipes")} />
        ) : (
          <ul className="space-y-2 text-sm">
            {recipes.map((recipe) => (
              <li key={recipe.id}>
                <Link
                  to={`/recipes/${recipe.id}`}
                  className={PRODUCT_TABLE_LINK_CLASS}
                >
                  {recipe.title}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel>
        <h2 className="mb-3 text-type-16 font-semibold">
          {t("dishes.vendors")}
        </h2>
        {vendors.length === 0 ? (
          <EmptyState density="inline" title={t("dishes.empty.vendors")} />
        ) : (
          <ul className="space-y-2 text-sm text-muted-foreground">
            {vendors.map((vendor) => (
              <li key={vendor.id}>{vendor.name}</li>
            ))}
          </ul>
        )}
      </Panel>

      <Button asChild variant="outline">
        <Link to="/dishes">{t("dishes.back")}</Link>
      </Button>
    </Stack>
  );
}
