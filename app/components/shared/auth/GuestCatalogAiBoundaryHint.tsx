import { Link, useLocation, useRouteLoaderData } from "react-router";

import { loginPath } from "~/shared/api/paths";
import { useI18n } from "~/shared/i18n/context";
import { buildCatalogSearchUrl } from "~/shared/navigation";

type RootAuthSlice = {
  demoLoginEnabled?: boolean;
  sessionAuthRole?: "requester" | "reviewer" | "admin" | null;
};

/**
 * Upfront guest vs demo-sign-in boundary beside catalog / AI inputs.
 * Surface: product + marketing.
 */
export function GuestCatalogAiBoundaryHint({
  className,
}: {
  className?: string;
}) {
  const { t } = useI18n();
  const location = useLocation();
  const root = useRouteLoaderData("root") as RootAuthSlice | undefined;
  const demoLoginEnabled = Boolean(root?.demoLoginEnabled);
  const signedIn = Boolean(root?.sessionAuthRole);

  if (signedIn) return null;

  const loginHref = demoLoginEnabled
    ? loginPath(`${location.pathname}${location.search}`)
    : null;

  return (
    <p
      className={className ?? "text-type-12 leading-snug text-muted-foreground"}
      data-testid="guest-catalog-ai-boundary-hint"
    >
      {demoLoginEnabled
        ? t("guest.boundary.catalogAi")
        : t("guest.boundary.catalogOnly")}{" "}
      <Link
        to={buildCatalogSearchUrl()}
        className="font-medium text-primary underline-offset-2 hover:underline"
        data-testid="guest-boundary-catalog-search"
      >
        {t("guest.boundary.manualSearch")}
      </Link>
      {loginHref ? (
        <>
          {" · "}
          <Link
            to={loginHref}
            className="font-medium text-primary underline-offset-2 hover:underline"
            data-testid="guest-boundary-demo-login"
          >
            {t("guest.boundary.demoSignIn")}
          </Link>
        </>
      ) : null}
    </p>
  );
}
