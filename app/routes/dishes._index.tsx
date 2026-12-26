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
import {
  getCanonicalUrl,
  pageStructuredData,
  seoMetaFromLoader,
} from "~/shared/seo";

export async function loader({ request }: LoaderFunctionArgs) {
  await ensureSeeded();
  const locale = await getLocale(request);
  const translations = getTranslations(locale);
  const title = t(translations, "dishes.page.title");
  const description = t(translations, "dishes.page.description");
  const canonical = getCanonicalUrl(request);
  return {
    dishes: getAllDishes().map((dish) => localizeDish(dish, locale)),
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
        { name: title, path: "/dishes" },
      ],
    }),
  };
}

export const meta: MetaFunction<typeof loader> = ({ data }) =>
  seoMetaFromLoader(data, {
    defaults: {
      title: "Dishes",
      description: "Demo dish catalog.",
    },
    type: "website",
  });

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
