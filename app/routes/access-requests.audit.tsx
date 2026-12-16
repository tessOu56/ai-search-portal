import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { data, Link, useLoaderData } from "react-router";

import { ProductPageShell } from "~/components/shared/product/ProductPageShell";
import { Button } from "~/components/ui/Button";
import { Callout } from "~/components/ui/Callout";
import { AuditTrailPanel } from "~/features/accessrequests/AuditTrailPanel";
import { listAuditEventsAsync } from "~/services/audit-log.server";
import { authenticateRequest, requireAuthRole } from "~/services/auth.server";
import { listAuditEventsResponseSchema } from "~/shared/contracts";
import { getLocale, getTranslations } from "~/shared/i18n";
import { useI18n } from "~/shared/i18n/context";
import { t } from "~/shared/i18n/server";
import { buildSeoMeta, getCanonicalUrl, getSeoFromLoader } from "~/shared/seo";

export async function loader({ request, context }: LoaderFunctionArgs) {
  const auth = authenticateRequest(request);
  if (!auth.ok) {
    return data(
      {
        denied: true as const,
        reason: "unauthenticated" as const,
        title: "",
        description: "",
        canonical: "",
        locale: "zh_TW",
      },
      { status: 401 }
    );
  }
  const roleGate = requireAuthRole(auth.user, ["admin"]);
  if (!roleGate.ok) {
    return data({
      denied: true as const,
      reason: "forbidden" as const,
      title: "",
      description: "",
      canonical: "",
      locale: "zh_TW",
    });
  }

  const locale = await getLocale(request);
  const translations = getTranslations(locale);
  const url = new URL(request.url);
  const rawLimit = Number.parseInt(url.searchParams.get("limit") ?? "50", 10);
  const limit = Number.isNaN(rawLimit) ? 50 : rawLimit;
  const body = listAuditEventsResponseSchema.parse(
    await listAuditEventsAsync(limit, context)
  );

  return data({
    denied: false as const,
    ...body,
    title: t(translations, "audit.page.title"),
    description: t(translations, "audit.page.description"),
    canonical: getCanonicalUrl(request),
    locale: locale.replace("-", "_"),
  });
}

export const meta: MetaFunction<typeof loader> = ({ data: loaderData }) => {
  const seo = getSeoFromLoader(loaderData);
  return buildSeoMeta({
    title: seo.title,
    description: seo.description,
    canonical: seo.canonical,
    locale: seo.locale,
    type: "website",
  });
};

export default function AccessRequestsAuditRoute() {
  const { t } = useI18n();
  const loaderData = useLoaderData<typeof loader>();

  if (loaderData.denied) {
    return (
      <ProductPageShell current={t("nav.audit-trail")}>
        <Callout tone="warning" role="status" data-testid="audit-trail-denied">
          {loaderData.reason === "forbidden"
            ? t("audit.denied.forbidden")
            : t("audit.denied.login")}
        </Callout>
        <Button asChild className="mt-space-16" variant="outline">
          <Link to="/login?next=/access-requests/audit">
            {t("login.page.title")}
          </Link>
        </Button>
      </ProductPageShell>
    );
  }

  return (
    <ProductPageShell current={t("nav.audit-trail")}>
      <AuditTrailPanel events={loaderData.data} total={loaderData.total} />
    </ProductPageShell>
  );
}
