import type { MetaFunction } from "react-router";
import { useLoaderData } from "react-router";

import { SearchTimeoutCaseStudyPage } from "~/components/app/developer/SearchTimeoutCaseStudyPage";
import { loadSearchTimeoutIncidentArtifact } from "~/features/casestudy/search-timeout-artifact.server";

export const meta: MetaFunction = () => [
  { title: "Case study · Search timeout · Portal" },
  {
    name: "description",
    content:
      "Cross-layer debugging narrative for catalog search timeouts with one request ID and reproducible harness output.",
  },
];

export function loader() {
  const artifact = loadSearchTimeoutIncidentArtifact();
  return { artifact };
}

export default function CaseStudySearchTimeoutRoute() {
  const { artifact } = useLoaderData<typeof loader>();
  return <SearchTimeoutCaseStudyPage artifact={artifact} />;
}
