import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { Link, useLoaderData } from "react-router";

import {
  ProductPageHeader,
  ProductPageShell,
} from "~/components/shared/product/ProductPageShell";
import { Button } from "~/components/ui/Button";
import { Panel } from "~/components/ui/Panel";
import { Stack } from "~/components/ui/Stack";
import { StatusChip } from "~/components/ui/StatusChip";
import { listDeveloperApis } from "~/features/developers/developer-apis.server";
import {
  getCanonicalUrl,
  pageStructuredData,
  seoMetaFromLoader,
} from "~/shared/seo";
import { SITE_NAME } from "~/shared/site-brand";

const DEVELOPERS_TITLE = "Developer Hub";
const DEVELOPERS_DESCRIPTION =
  "Read-only API explorer for the Portal demo. Try-it calls sandbox fixtures only.";

export function loader({ request }: LoaderFunctionArgs) {
  const canonical = getCanonicalUrl(request);
  const title = `${DEVELOPERS_TITLE} · ${SITE_NAME}`;
  return {
    apis: listDeveloperApis(),
    title,
    description: DEVELOPERS_DESCRIPTION,
    canonical,
    locale: "en_US",
    structuredData: pageStructuredData({
      canonical,
      title,
      description: DEVELOPERS_DESCRIPTION,
      locale: "en",
      breadcrumbs: [
        { name: SITE_NAME, path: "/" },
        { name: DEVELOPERS_TITLE, path: "/developers" },
      ],
    }),
  };
}

export const meta: MetaFunction<typeof loader> = ({ data }) =>
  seoMetaFromLoader(data, { type: "website" });

export default function DevelopersIndexRoute() {
  const { apis } = useLoaderData<typeof loader>();

  return (
    <ProductPageShell current="APIs">
      <ProductPageHeader
        extra={
          <StatusChip status="neutral">Developer Hub · sandbox</StatusChip>
        }
        title="APIs"
        description="Read-only catalog. Try-it returns labelled mock responses — no production writes, real keys, Neon, or dishes REST."
      />
      <Stack gap="md">
        {apis.map((api) => (
          <Panel key={api.id}>
            <Stack gap="sm">
              <div className="flex flex-wrap items-start justify-between gap-stack-dense">
                <h2 className="font-display text-type-20 font-medium tracking-tight text-foreground">
                  {api.name}
                </h2>
                <p className="text-type-12 text-muted-foreground">
                  {api.basePath} · v{api.version}
                </p>
              </div>
              <p className="max-w-2xl text-type-14 text-muted-foreground">
                {api.description}
              </p>
              <div>
                <Button asChild size="sm" variant="outline">
                  <Link to={`/developers/apis/${api.id}`}>Open explorer</Link>
                </Button>
              </div>
            </Stack>
          </Panel>
        ))}
      </Stack>
    </ProductPageShell>
  );
}
