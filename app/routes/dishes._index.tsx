import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { Link, useLoaderData } from "react-router";

import { ProductPageHeader } from "~/components/shared/product/ProductPageShell";
import { DataTable } from "~/components/ui/DataTable";
import { EmptyState } from "~/components/ui/EmptyState";
import { Stack } from "~/components/ui/Stack";
import { getAllDishes } from "~/features/dish/dish.server";
import { PRODUCT_TABLE_LINK_CLASS } from "~/lib/experience-nav";
import { ensureSeeded } from "~/services/seed.server";
import { localizeDish } from "~/shared/food-catalog-locale";
import { getLocale, getTranslations } from "~/shared/i18n";
import { useI18n } from "~/shared/i18n/context";
import { t } from "~/shared/i18n/server";
import { buildSeoMeta, getCanonicalUrl, getSeoFromLoader } from "~/shared/seo";

export async function loader({ request }: LoaderFunctionArgs) {
  await ensureSeeded();
  const locale = await getLocale(request);
  const translations = getTranslations(locale);
  return {
    dishes: getAllDishes().map((dish) => localizeDish(dish, locale)),
    title: t(translations, "dishes.page.title"),
    description: t(translations, "dishes.page.description"),
    canonical: getCanonicalUrl(request),
    locale: locale.replace("-", "_"),
  };
}

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  const seo = getSeoFromLoader(data, {
    title: "Dishes",
    description: "Demo dish catalog.",
  });
  return buildSeoMeta({
    title: seo.title,
    description: seo.description,
    canonical: seo.canonical,
    locale: seo.locale,
    type: "website",
  });
};

export default function DishesIndexPage() {
  const { dishes } = useLoaderData<typeof loader>();
  const { t } = useI18n();
  return (
    <Stack gap="lg">
      <ProductPageHeader
        title={t("nav.dishes")}
        description={t("dishes.page.lead")}
      />
      {dishes.length === 0 ? (
        <EmptyState title={t("dishes.empty")} />
      ) : (
        <div className="overflow-x-auto">
          <DataTable
            columns={[
              {
                key: "name",
                header: t("dishes.col.name"),
                accessor: (row) => (
                  <Link
                    to={`/dishes/${row.id}`}
                    className={PRODUCT_TABLE_LINK_CLASS}
                  >
                    {row.name}
                  </Link>
                ),
              },
              {
                key: "description",
                header: t("dishes.col.description"),
                accessor: (row) => (
                  <span className="text-muted-foreground">
                    {row.description ?? t("dishes.noDescription")}
                  </span>
                ),
              },
              {
                key: "region",
                header: t("dishes.col.region"),
                accessor: (row) => (
                  <span className="text-muted-foreground">{row.region}</span>
                ),
              },
            ]}
            rows={dishes}
            getRowKey={(row) => row.id}
          />
        </div>
      )}
    </Stack>
  );
}
