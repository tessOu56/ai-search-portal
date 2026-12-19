import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { data, Link, useLoaderData } from "react-router";

import { ProductPageShell } from "~/components/shared/product/ProductPageShell";
import { Button } from "~/components/ui/Button";
import { Callout } from "~/components/ui/Callout";
import { AuditTrailPanel } from "~/features/accessrequests/AuditTrailPanel";
import { authenticateRequest, requireAuthRole } from "~/services/auth.server";
import { queryAuditEventsForHttp } from "~/services/governance-list.server";
import { runWithPreviewGovernance } from "~/services/preview-governance-journal.server";
import { structuredApiErrorSchema } from "~/shared/contracts";
import { getLocale, getTranslations } from "~/shared/i18n";
import { useI18n } from "~/shared/i18n/context";
import { t } from "~/shared/i18n/server";
import { buildSeoMeta, getCanonicalUrl, getSeoFromLoader } from "~/shared/seo";

export async function loader({ request, context }: LoaderFunctionArgs) {
  return runWithPreviewGovernance(request, context, () =>
    loadAuditTrail(request, context)
  );
}

async function loadAuditTrail(request: Request, context: unknown) {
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
  const listResult = await queryAuditEventsForHttp(request, context);
  if (!listResult.ok) {
    const payload = structuredApiErrorSchema.safeParse(
      await listResult.response.json()
    );
    return data({
      denied: false as const,
      listError: payload.success ? payload.data : undefined,
      data: [],
      total: 0,
      meta: undefined,
      title: t(translations, "audit.page.title"),
      description: t(translations, "audit.page.description"),
      canonical: getCanonicalUrl(request),
      locale: locale.replace("-", "_"),
    });
  }

  return data({
    denied: false as const,
    ...listResult.body,
    listError: undefined,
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
      <AuditTrailPanel
        events={loaderData.data}
        total={loaderData.total}
        meta={loaderData.meta}
        listError={loaderData.listError}
      />
    </ProductPageShell>
  );
}
