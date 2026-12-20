import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import { Form, Link, redirect, useLoaderData } from "react-router";

import { ProductPageHeader } from "~/components/shared/product/ProductPageShell";
import { Button } from "~/components/ui/Button";
import { Callout } from "~/components/ui/Callout";
import { Container } from "~/components/ui/Container";
import { Stack } from "~/components/ui/Stack";
import { authenticateRequest } from "~/services/auth.server";
import {
  configuredDemoRoles,
  type DemoLoginRole,
  demoLogoutSetCookie,
  isDemoLoginAvailable,
  isDemoLoginEnabled,
  mintDemoSessionCookie,
  parseDemoLoginRole,
} from "~/services/demo-login.server";
import { rejectIfRateLimited } from "~/services/route-guard.server";
import { LOGIN_PATH } from "~/shared/api/paths";
import { getLocale, getTranslations } from "~/shared/i18n";
import { useI18n } from "~/shared/i18n/context";
import { t } from "~/shared/i18n/server";
import { buildSeoMeta, getCanonicalUrl, getSeoFromLoader } from "~/shared/seo";
import { safeInternalRedirectPath } from "~/shared/utils/safe-url";

function notFound(): Response {
  return new Response("Not Found", { status: 404, statusText: "Not Found" });
}

function defaultDemoLoginDestination(
  role: DemoLoginRole,
  next: string
): string {
  const useRoleHome = next === "/" || !next;
  if (useRoleHome && role === "reviewer") {
    return "/access-requests/review?sessionRole=owner";
  }
  if (useRoleHome && role === "admin") {
    return "/access-requests/audit";
  }
  return next;
}

function nextPathFrom(request: Request, form?: FormData): string {
  const url = new URL(request.url);
  const raw =
    (typeof form?.get("next") === "string" ? form.get("next") : null) ??
    url.searchParams.get("next");
  return safeInternalRedirectPath(
    typeof raw === "string" ? raw : null,
    url.origin
  );
}

export async function loader({ request }: LoaderFunctionArgs) {
  if (!isDemoLoginEnabled()) throw notFound();

  const locale = await getLocale(request);
  const translations = getTranslations(locale);
  const auth = authenticateRequest(request);
  const currentRole = auth.ok ? auth.user.authRole : null;
  const availableRoles = configuredDemoRoles();
  const loginAvailable = isDemoLoginAvailable();
  const title = t(translations, "login.page.title");
  const description = t(translations, "login.page.description");
  const canonical = getCanonicalUrl(request);

  return {
    title,
    description,
    canonical,
    locale: locale.replace("-", "_"),
    availableRoles,
    loginAvailable,
    currentRole,
    next: nextPathFrom(request),
  };
}

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  const seo = getSeoFromLoader(data, {
    title: "示範登入",
    description: "測試站示範模式，一鍵切換角色。",
  });
  return [
    ...buildSeoMeta({
      title: seo.title,
      description: seo.description,
      canonical: seo.canonical,
      locale: seo.locale,
      type: "website",
    }),
    { name: "robots", content: "noindex, nofollow" },
  ];
};

export async function action({ request }: ActionFunctionArgs) {
  if (!isDemoLoginEnabled()) throw notFound();
  if (request.method !== "POST") {
    return redirect(LOGIN_PATH, { status: 405 });
  }

  const limited = rejectIfRateLimited(request, "auth");
  if (limited) return limited;

  const form = await request.formData();
  const intent = form.get("intent");
  const next = nextPathFrom(request, form);

  if (intent === "logout") {
    const dest =
      typeof form.get("next") === "string" && form.get("next")
        ? next
        : LOGIN_PATH;
    return redirect(dest, {
      headers: { "Set-Cookie": demoLogoutSetCookie() },
    });
  }

  if (intent !== "enter") {
    return redirect(LOGIN_PATH);
  }

  const role = parseDemoLoginRole(form.get("role"));
  if (!role) {
    return new Response("Invalid demo role", { status: 400 });
  }

  const minted = mintDemoSessionCookie(role);
  if (!minted.ok) {
    return new Response(minted.error, { status: minted.status });
  }

  const destination = defaultDemoLoginDestination(role, next);

  return redirect(destination, {
    headers: { "Set-Cookie": minted.setCookie },
  });
}

const ROLE_ORDER: DemoLoginRole[] = ["requester", "reviewer", "admin"];

export default function DemoLoginPage() {
  const { t, locale } = useI18n();
  const { availableRoles, loginAvailable, currentRole, next } =
    useLoaderData<typeof loader>();
  const catalogHref = "/catalog-search?scope=public";

  return (
    <Container className="py-space-32">
      <div data-testid="demo-login-page">
        <Stack gap="lg">
          <ProductPageHeader
            title={t("login.page.title")}
            description={
              loginAvailable
                ? t("login.page.description")
                : t("login.unavailable.description")
            }
            extra={
              <Callout
                tone={loginAvailable ? "warning" : "info"}
                role="status"
                data-testid="demo-login-banner"
              >
                {loginAvailable
                  ? t("login.banner")
                  : t("login.unavailable.reason")}
              </Callout>
            }
          />

          {currentRole ? (
            <p data-testid="demo-login-current">
              {t("login.current", { role: t(`login.role.${currentRole}`) })}
            </p>
          ) : null}

          {loginAvailable ? (
            <div className="grid gap-space-16 md:grid-cols-3">
              {ROLE_ORDER.filter((role) => availableRoles.includes(role)).map(
                (role) => (
                  <Form
                    method="post"
                    key={role}
                    className="flex flex-col rounded-[var(--radius)] border border-border bg-card p-space-32"
                  >
                    <input type="hidden" name="intent" value="enter" />
                    <input type="hidden" name="role" value={role} />
                    {next !== "/" ? (
                      <input type="hidden" name="next" value={next} />
                    ) : null}
                    <p className="mb-space-8 font-display text-type-26 font-medium text-foreground">
                      {t(`login.role.${role}`)}
                    </p>
                    <p className="mb-space-16 flex-1 text-type-14 leading-body text-muted-foreground">
                      {t(`login.role.${role}.desc`)}
                    </p>
                    <Button
                      type="submit"
                      variant={role === "requester" ? "default" : "outline"}
                      data-testid={`demo-login-${role}`}
                      className="w-full"
                    >
                      {t(`login.enter.${role}`)}
                    </Button>
                  </Form>
                )
              )}
            </div>
          ) : (
            <div
              className="max-w-xl space-y-space-16 rounded-[var(--radius)] border border-border bg-card p-space-32"
              data-testid="demo-login-unavailable"
            >
              <Button asChild>
                <Link to={catalogHref} data-testid="demo-login-browse-catalog">
                  {t("login.unavailable.browseCatalog")}
                </Link>
              </Button>
            </div>
          )}

          {currentRole ? (
            <Form method="post">
              <input type="hidden" name="intent" value="logout" />
              <Button type="submit" variant="outline" data-testid="demo-logout">
                {t("login.logout")}
              </Button>
            </Form>
          ) : null}

          <p>
            <Link
              to={locale === "en" ? "/en" : "/"}
              className="text-primary hover:underline"
            >
              {t("login.continue")}
            </Link>
          </p>
        </Stack>
      </div>
    </Container>
  );
}
