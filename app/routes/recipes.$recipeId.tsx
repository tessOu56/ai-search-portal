import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { Link, useLoaderData } from "react-router";

import { ProductPageHeader } from "~/components/shared/product/ProductPageShell";
import { Button } from "~/components/ui/Button";
import { Panel } from "~/components/ui/Panel";
import { Stack } from "~/components/ui/Stack";
import { StatusChip } from "~/components/ui/StatusChip";
import { getRecipe } from "~/features/recipe/recipe.server";
import { ensureSeeded } from "~/services/seed.server";
import { localizeRecipe } from "~/shared/food-catalog-locale";
import { getLocale, getTranslations } from "~/shared/i18n";
import { useI18n } from "~/shared/i18n/context";
import { t } from "~/shared/i18n/server";
import { buildSeoMeta, getCanonicalUrl, getSeoFromLoader } from "~/shared/seo";

export async function loader({ request, params }: LoaderFunctionArgs) {
  await ensureSeeded();
  const recipeId = params.recipeId;
  if (!recipeId) throw new Response("Missing recipeId", { status: 400 });
  const recipe = getRecipe(recipeId);
  if (!recipe) throw new Response("Recipe not found", { status: 404 });
  const locale = await getLocale(request);
  const translations = getTranslations(locale);
  const localized = localizeRecipe(recipe, locale);
  return {
    recipe: localized,
    title: localized.title,
    description:
      localized.description ?? t(translations, "recipes.page.description"),
    canonical: getCanonicalUrl(request),
    locale: locale.replace("-", "_"),
  };
}

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  const seo = getSeoFromLoader(data, {
    title: "Recipe",
    description: "Demo recipe detail.",
  });
  return buildSeoMeta({
    title: seo.title,
    description: seo.description,
    canonical: seo.canonical,
    locale: seo.locale,
    type: "article",
  });
};

export default function RecipeDetailPage() {
  const { recipe } = useLoaderData<typeof loader>();
  const { t } = useI18n();
  return (
    <Stack gap="lg">
      <ProductPageHeader
        title={recipe.title}
        description={recipe.description ?? t("recipes.noDescription")}
      />

      <Panel>
        <h2 className="mb-3 text-type-16 font-semibold">
          {t("recipes.steps")}
        </h2>
        <ol className="space-y-2 text-sm">
          {recipe.instructions.map((step) => (
            <li key={step.stepNumber}>
              {step.stepNumber}. {step.instruction}
            </li>
          ))}
        </ol>
      </Panel>

      <Panel>
        <h2 className="mb-3 text-type-16 font-semibold">
          {t("recipes.properties")}
        </h2>
        <div className="flex flex-wrap gap-space-8">
          {recipe.properties.map((prop) => (
            <StatusChip key={prop} status="info">
              {prop}
            </StatusChip>
          ))}
        </div>
      </Panel>

      <Button asChild variant="outline">
        <Link to="/recipes">{t("recipes.back")}</Link>
      </Button>
    </Stack>
  );
}
