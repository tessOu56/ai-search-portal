import { Link } from "react-router";

import { HomeIntro } from "~/components/app/home/HomeIntro";
import { WorkspaceFooter } from "~/components/app/workspace/WorkspaceFooter";
import { Container } from "~/components/ui/Container";
import { useI18n } from "~/shared/i18n/context";
import { localizedMarketingPath } from "~/shared/locale-path";

/**
 * Standalone product explainer (marketing surface).
 */
export function AboutExplainerPage() {
  const { t, locale } = useI18n();
  const homeHref = localizedMarketingPath(
    locale === "en" ? "/en" : "/",
    locale
  );
  const otherLocale = locale === "en" ? "zh-TW" : "en";
  const alternateHref = localizedMarketingPath("/about", otherLocale);

  return (
    <div className="relative min-h-full">
      <Container className="mx-auto max-w-5xl px-space-16 pb-space-8 pt-section md:px-space-32">
        <p className="mb-space-8 text-type-14 text-muted-foreground">
          <Link
            to={homeHref}
            className="text-primary underline underline-offset-4"
          >
            {t("nav.back")}
          </Link>
        </p>
        <h1 className="text-type-40 md:text-type-48 font-display font-medium text-foreground">
          {t("about.page.title")}
        </h1>
        <p className="mt-space-8 max-w-2xl text-type-16 leading-body text-muted-foreground">
          {t("about.page.lead")}
        </p>
        <p className="mt-space-16 text-type-14">
          <Link
            to={alternateHref}
            className="text-primary underline underline-offset-4"
            hrefLang={otherLocale === "en" ? "en" : "zh-TW"}
          >
            {t("about.page.alt_locale")}
          </Link>
        </p>
      </Container>
      <HomeIntro />
      <WorkspaceFooter />
    </div>
  );
}
