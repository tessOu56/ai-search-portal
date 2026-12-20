import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router";

import { Button } from "~/components/ui/Button";
import { Container } from "~/components/ui/Container";
import { Stack } from "~/components/ui/Stack";
import {
  backFallbackHref,
  canGoBackFromHistory,
  OVERVIEW_HOME,
  OVERVIEW_HOME_EN,
  overviewHomeHref,
} from "~/lib/workspace-mode";
import { useI18n } from "~/shared/i18n/context";

export type ProductCrumb = { to: string; label: string };

function isOverviewHomeCrumb(to: string): boolean {
  return (
    to === "/" ||
    to === "" ||
    to === "/en" ||
    to === OVERVIEW_HOME ||
    to === OVERVIEW_HOME_EN
  );
}

function normalizeCrumbs(
  crumbs: ProductCrumb[] | undefined,
  homeLabel: string,
  overviewHref: string
): ProductCrumb[] {
  const trail = crumbs ?? [{ to: overviewHref, label: homeLabel }];
  return trail.map((crumb, index) => {
    if (index === 0 && isOverviewHomeCrumb(crumb.to)) {
      return { ...crumb, to: overviewHref };
    }
    return crumb;
  });
}

export function ProductPageShell({
  crumbs,
  current,
  children,
}: {
  crumbs?: ProductCrumb[];
  current: string;
  children: ReactNode;
}) {
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const overviewHref = overviewHomeHref(locale);
  const trail = normalizeCrumbs(crumbs, t("app.title"), overviewHref);
  const fallback = backFallbackHref(trail);
  const localizedFallback =
    fallback === OVERVIEW_HOME || fallback === OVERVIEW_HOME_EN
      ? overviewHref
      : fallback;

  return (
    <div className="bg-background">
      <Container className="p-space-16 md:p-space-32">
        <Stack gap="lg">
          <nav
            className="flex flex-wrap items-center gap-space-8 text-type-12 text-muted-foreground"
            aria-label={t("nav.breadcrumb")}
          >
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="gap-inline px-space-8"
              onClick={() => {
                if (canGoBackFromHistory()) {
                  void navigate(-1);
                  return;
                }
                void navigate(localizedFallback);
              }}
            >
              <ArrowLeft className="size-4" aria-hidden />
              {t("nav.back")}
            </Button>
            {trail.map((crumb) => (
              <span key={`${crumb.to}:${crumb.label}`}>
                <span className="mx-space-8" aria-hidden>
                  /
                </span>
                <Link
                  to={crumb.to}
                  className="hover:text-foreground hover:underline"
                >
                  {crumb.label}
                </Link>
              </span>
            ))}
            <span className="mx-space-8" aria-hidden>
              /
            </span>
            <span className="text-foreground" aria-current="page">
              {current}
            </span>
          </nav>
          {children}
        </Stack>
      </Container>
    </div>
  );
}

export function ProductPageHeader({
  title,
  description,
  extra,
  actions,
  eyebrow,
}: {
  title: string;
  description?: ReactNode;
  extra?: ReactNode;
  actions?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <header className="space-y-space-8">
      {eyebrow ? (
        <p className="text-type-12 font-medium tracking-wide text-muted-foreground">
          {eyebrow}
        </p>
      ) : null}
      {extra}
      <div className="flex flex-wrap items-start justify-between gap-stack-dense">
        <h1 className="font-display text-type-32 font-medium tracking-tight text-foreground md:text-type-36 lg:text-type-42">
          {title}
        </h1>
        {actions}
      </div>
      {description ? (
        <div className="max-w-2xl text-type-16 text-muted-foreground">
          {description}
        </div>
      ) : null}
    </header>
  );
}
