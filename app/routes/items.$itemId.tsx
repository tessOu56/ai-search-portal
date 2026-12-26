import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { Link, useLoaderData } from "react-router";

import { ProductPageHeader } from "~/components/shared/product/ProductPageShell";
import { Button } from "~/components/ui/Button";
import { Panel } from "~/components/ui/Panel";
import { Stack } from "~/components/ui/Stack";
import { getMockItem } from "~/services/mock-items.server";
import {
  getCanonicalUrl,
  pageStructuredData,
  seoMetaFromLoader,
} from "~/shared/seo";
import { SITE_NAME } from "~/shared/site-brand";

export function loader({ request, params }: LoaderFunctionArgs) {
  const itemId = params.itemId;
  if (!itemId) throw new Response("Missing itemId", { status: 400 });
  const item = getMockItem(itemId);
  if (!item) throw new Response("Not found", { status: 404 });
  const title = `Item #${item.id}`;
  const description = item.description ?? "Read-only seeded catalog record.";
  const canonical = getCanonicalUrl(request);
  return {
    item,
    title,
    description,
    canonical,
    locale: "en_US",
    structuredData: pageStructuredData({
      canonical,
      title,
      description,
      locale: "en",
      breadcrumbs: [
        { name: SITE_NAME, path: "/" },
        { name: "Items", path: "/items" },
        { name: title, path: `/items/${item.id}` },
      ],
    }),
  };
}

export const meta: MetaFunction<typeof loader> = ({ data }) =>
  seoMetaFromLoader(data, { type: "article" });

export default function ItemDetailPage() {
  const { item } = useLoaderData<typeof loader>();

  return (
    <Stack gap="lg">
      <ProductPageHeader title={`Item #${item.id}`} />
      <Panel>
        <Stack gap="md">
          <div>
            <p className="text-type-12 font-medium text-muted-foreground">
              名稱
            </p>
            <p className="text-type-16 text-foreground">{item.name}</p>
          </div>
          <div>
            <p className="text-type-12 font-medium text-muted-foreground">
              描述
            </p>
            <p className="text-type-16 text-muted-foreground">
              {item.description ?? "（無描述）"}
            </p>
          </div>
          <Button asChild variant="outline">
            <Link to="/items">返回列表</Link>
          </Button>
        </Stack>
      </Panel>
    </Stack>
  );
}
