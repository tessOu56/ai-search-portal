import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { useLoaderData } from "react-router";

import { SearchTimeoutCaseStudyPage } from "~/components/app/developer/SearchTimeoutCaseStudyPage";
import { loadSearchTimeoutIncidentArtifact } from "~/features/casestudy/search-timeout-artifact.server";
import {
  getCanonicalUrl,
  pageStructuredData,
  seoMetaFromLoader,
} from "~/shared/seo";
import { SITE_NAME } from "~/shared/site-brand";

const CASE_TITLE = `Case study · Search timeout · ${SITE_NAME}`;
const CASE_DESCRIPTION =
  "Cross-layer debugging narrative for catalog search timeouts with one request ID and reproducible harness output.";

export const meta: MetaFunction<typeof loader> = ({ data }) =>
  seoMetaFromLoader(data, { type: "article" });

export function loader({ request }: LoaderFunctionArgs) {
  const artifact = loadSearchTimeoutIncidentArtifact();
  const canonical = getCanonicalUrl(request);
  return {
    artifact,
    title: CASE_TITLE,
    description: CASE_DESCRIPTION,
    canonical,
    locale: "en_US",
    structuredData: pageStructuredData({
      canonical,
      title: CASE_TITLE,
      description: CASE_DESCRIPTION,
      locale: "en",
      breadcrumbs: [
        { name: SITE_NAME, path: "/" },
        {
          name: "Case study · Search timeout",
          path: "/case-study/search-timeout",
        },
      ],
    }),
  };
}

export default function CaseStudySearchTimeoutRoute() {
  const { artifact } = useLoaderData<typeof loader>();
  return <SearchTimeoutCaseStudyPage artifact={artifact} />;
}
