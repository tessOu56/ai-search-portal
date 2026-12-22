import type { LoaderFunctionArgs, MetaFunction } from "react-router";

import { AboutExplainerPage } from "~/components/app/home/AboutExplainerPage";
import { buildMarketingSeo } from "~/features/home/home-seo.server";
import { getLocale } from "~/shared/i18n";
import { redirectChineseMarketingPathWhenEnglish } from "~/shared/locale-redirect.server";
import { buildSeoMeta, getSeoFromLoader } from "~/shared/seo";
import { SITE_NAME } from "~/shared/site-brand";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const englishRedirect =
    await redirectChineseMarketingPathWhenEnglish(request);
  if (englishRedirect) return englishRedirect;
  const locale = await getLocale(request);
  const pathname = new URL(request.url).pathname.replace(/\/$/, "") || "/";
  const marketingPath = pathname === "/en/about" ? "/en/about" : "/about";
  return buildMarketingSeo(request, {
    locale,
    pathname: marketingPath,
    pageTitleSuffix: locale === "en" ? "About" : "關於",
  });
};

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  const seo = getSeoFromLoader(data);
  return [
    ...buildSeoMeta({
      title: seo.title,
      description: seo.description,
      canonical: seo.canonical,
      image: seo.image,
      imageAlt: `${SITE_NAME} product overview`,
      locale: seo.locale,
      localeAlternates: seo.localeAlternates ?? [],
      hreflang: seo.hreflang ?? [],
    }),
    ...seo.structuredData.map((obj) => ({ "script:ld+json": obj })),
  ];
};

export default function AboutRoute() {
  return <AboutExplainerPage />;
}
