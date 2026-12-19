import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import {
  data,
  Link,
  useActionData,
  useLoaderData,
  useNavigation,
} from "react-router";

import { ProductPageShell } from "~/components/shared/product/ProductPageShell";
import { Button } from "~/components/ui/Button";
import { MyApisPanel } from "~/features/accessrequests";
import {
  expireStaleAccessApplicationsAsync,
  getAccessApplicationAsync,
  submitDraftAccessApplicationAsync,
} from "~/services/access-request-store.server";
import {
  assertCanMutateOwn,
  authenticateRequest,
  requireAuthRole,
} from "~/services/auth.server";
import { queryAccessApplicationsForHttp } from "~/services/governance-list.server";
import { runWithPreviewGovernance } from "~/services/preview-governance-journal.server";
import { rejectIfRateLimited } from "~/services/route-guard.server";
import {
  type AccessApplicationContract,
  type GovernanceListMeta,
  type GovernanceSessionRole,
  governanceSessionRoleSchema,
  type Principal,
  type StructuredApiError,
  structuredApiErrorSchema,
} from "~/shared/contracts";
import { getLocale, getTranslations } from "~/shared/i18n";
import { useI18n } from "~/shared/i18n/context";
import { t } from "~/shared/i18n/server";
import { buildSeoMeta, getCanonicalUrl, getSeoFromLoader } from "~/shared/seo";

const MY_REQUESTS_TITLE_KEY = "nav.my-requests";

function resolveSessionRole(raw: string | null): GovernanceSessionRole {
  const parsed = governanceSessionRoleSchema.safeParse(raw);
  return parsed.success ? parsed.data : "requester";
}

function myApisFail(text: string, status: number) {
  return data({ ok: false as const, text }, { status });
}

async function submitDraftFromForm(
  user: Principal,
  form: FormData,
  context?: unknown
) {
  const id = String(form.get("requestId") ?? "");
  const current = await getAccessApplicationAsync(id, context);
  if (current) {
    const ownGate = assertCanMutateOwn(user, current);
    if (!ownGate.ok) return myApisFail(ownGate.error, ownGate.status);
  }
  const updated = await submitDraftAccessApplicationAsync(id, context);
  if (!updated.ok) {
    const conflict = updated.reason === "invalid_transition";
    return myApisFail(
      "Draft not found or already submitted",
      conflict ? 409 : 404
    );
  }
  return data({
    ok: true as const,
    text: `${updated.data.assetName} → ${updated.data.status}`,
  });
}

async function expireStaleAsAdmin(user: Principal, context?: unknown) {
  const adminGate = requireAuthRole(user, ["admin"]);
  if (!adminGate.ok) return myApisFail(adminGate.error, adminGate.status);
  const expired = await expireStaleAccessApplicationsAsync(
    0,
    Date.now(),
    context
  );
  return data({
    ok: true as const,
    text: `Expired ${expired.length} application(s)`,
  });
}

export async function action({ request, context }: ActionFunctionArgs) {
  return runWithPreviewGovernance(request, context, () =>
    mutateMyRequests(request, context)
  );
}

async function mutateMyRequests(request: Request, context: unknown) {
  const limited = rejectIfRateLimited(request, "governanceWrite");
  if (limited) return myApisFail("Too many requests", 429);
  const auth = authenticateRequest(request);
  if (!auth.ok) return myApisFail(auth.error, auth.status);

  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  if (intent === "submit-draft")
    return submitDraftFromForm(auth.user, form, context);
  if (intent === "expire-stale") return expireStaleAsAdmin(auth.user, context);
  return data({ ok: false as const, text: "Unknown intent" }, { status: 400 });
}

export async function loader({ request, context }: LoaderFunctionArgs) {
  return runWithPreviewGovernance(request, context, () =>
    loadMyRequests(request, context)
  );
}

async function loadMyRequests(request: Request, context: unknown) {
  await expireStaleAccessApplicationsAsync(undefined, undefined, context);
  const url = new URL(request.url);
  const sessionRole = resolveSessionRole(url.searchParams.get("sessionRole"));
  const principal = authenticateRequest(request);
  let applications: AccessApplicationContract[] = [];
  let applicationsMeta: GovernanceListMeta | undefined;
  let listError: StructuredApiError | undefined;
  if (principal.ok) {
    const listResult = await queryAccessApplicationsForHttp(
      request,
      principal.user,
      context
    );
    if (listResult.ok) {
      applications = listResult.body.data;
      applicationsMeta = listResult.body.meta;
    } else {
      const payload = structuredApiErrorSchema.safeParse(
        await listResult.response.json()
      );
      listError = payload.success ? payload.data : undefined;
    }
  }
  const highlightId = url.searchParams.get("highlight") ?? undefined;
  const locale = await getLocale(request);
  const translations = getTranslations(locale);
  const canonical = getCanonicalUrl(request);
  return data({
    sessionRole,
    applications,
    applicationsMeta,
    listError,
    highlightId,
    title: t(translations, MY_REQUESTS_TITLE_KEY),
    description: t(translations, "my-apis.page.description"),
    canonical,
    locale: locale.replace("-", "_"),
  });
}

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  const seo = getSeoFromLoader(data);
  return buildSeoMeta({
    title: seo.title,
    description: seo.description,
    canonical: seo.canonical,
    locale: seo.locale,
    type: "website",
  });
};

export default function MyApisRoute() {
  const { t } = useI18n();
  const {
    sessionRole,
    applications,
    applicationsMeta,
    listError,
    highlightId,
  } = useLoaderData<typeof loader>();
  const actionMessage = useActionData<typeof action>();
  const navigation = useNavigation();
  const loading =
    navigation.state === "loading" &&
    navigation.formMethod == null &&
    navigation.location?.pathname === "/my-apis";
  return (
    <ProductPageShell current={t(MY_REQUESTS_TITLE_KEY)}>
      <MyApisPanel
        applications={applications}
        applicationsMeta={applicationsMeta}
        listError={listError}
        sessionRole={sessionRole}
        loading={loading}
        actionMessage={actionMessage}
        highlightId={highlightId}
      />
    </ProductPageShell>
  );
}

/** Route-level error state (four-state completeness — mirrors catalog-search / metadata). */
export function ErrorBoundary() {
  const { t } = useI18n();
  return (
    <ProductPageShell current={t(MY_REQUESTS_TITLE_KEY)}>
      <div className="space-y-space-12 border-destructive/30 bg-destructive/5 p-space-24 rounded-[var(--radius)] border">
        <h1 className="text-type-18 font-medium text-destructive">
          {t("my-apis.error.title")}
        </h1>
        <p className="text-type-14 text-muted-foreground">
          {t("my-apis.error.body")}
        </p>
        <Button asChild>
          <Link to="/my-apis?sessionRole=requester">
            {t("my-apis.error.retry")}
          </Link>
        </Button>
      </div>
    </ProductPageShell>
  );
}
