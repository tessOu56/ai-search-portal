import type { LoaderFunctionArgs } from "react-router";

import { listPublicIndexPages } from "~/shared/public-index.server";
import { getDefaultOgImageUrl, getOrigin } from "~/shared/seo";
import {
  OG_IMAGE_PATH,
  SEO_TAGLINE_EN,
  SEO_TAGLINE_ZH,
  SITE_AUTHOR,
  SITE_NAME,
  WEB_MANIFEST_PATH,
} from "~/shared/site-brand";

/**
 * GET /api/site-meta
 * JSON index for crawlers and AI: site info + public pages with title/description.
 * Chat SSE answers are mock fixtures and are not listed as indexed content.
 */
export function loader({ request }: LoaderFunctionArgs) {
  const origin = getOrigin(request);
  const pages = listPublicIndexPages();

  const site = {
    name: SITE_NAME,
    nameZh: SITE_NAME,
    description: SEO_TAGLINE_EN,
    descriptionZh: SEO_TAGLINE_ZH,
    url: origin,
    author: {
      name: SITE_AUTHOR.name,
      sameAs: [SITE_AUTHOR.linkedIn, SITE_AUTHOR.github],
    },
    openGraphImage: getDefaultOgImageUrl(origin),
    manifest: `${origin}${WEB_MANIFEST_PATH}`,
    sitemap: `${origin}/sitemap.xml`,
    robots: `${origin}/robots.txt`,
    llms: `${origin}/llms.txt`,
    ogImagePath: OG_IMAGE_PATH,
    locale: ["zh-TW", "en"] as const,
    routes: {
      homeZh: `${origin}/`,
      homeEn: `${origin}/en`,
      aboutZh: `${origin}/about`,
      aboutEn: `${origin}/en/about`,
    },
  };

  return Response.json(
    { site, pages },
    {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    }
  );
}
