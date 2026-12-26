import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import {
  data,
  isRouteErrorResponse,
  Link,
  useActionData,
  useLoaderData,
  useNavigation,
  useRouteError,
} from "react-router";
import { z } from "zod";

import { ErrorBoundaryFallback } from "~/components/app/errorboundary";
import { buildDetailGenUiDocument } from "~/components/shared/genui";
import { Button } from "~/components/ui/Button";
import { Skeleton } from "~/components/ui/Skeleton";
import {
  MetadataAssetAccessRestrictedView,
  MetadataAssetDetailView,
} from "~/features/metadata";
import { resolveAssetPermissionPreviewLines } from "~/features/metadata/asset-permission-preview";
import { isMetadataPurposeRoleComboBlocked } from "~/features/metadata/metadata-access-eligibility";
import {
  evaluateMetadataAccess,
  submitMetadataAccessRequestAsync,
} from "~/services/access-policy.server";
import { getLatestAccessApplicationForAsset } from "~/services/access-request-store.server";
import { authenticateRequest } from "~/services/auth.server";
import { parsePackIdFromRequest } from "~/services/context-pack.server";
import { isDemoLoginEnabled } from "~/services/demo-login.server";
import {
  getMetadataAsset,
  resolveMetadataLineage,
} from "~/services/metadata.server";
import { runWithPreviewGovernance } from "~/services/preview-governance-journal.server";
import { rejectIfRateLimited } from "~/services/route-guard.server";
import { resolveScopeClassificationsFromRequest } from "~/services/scope-param.server";
import type {
  AccessRequestLifecycleStatus,
  MetadataAssetSummaryContract,
} from "~/shared/contracts";
import {
  genUiDocumentSchema,
  metadataAccessRequestSchema,
} from "~/shared/contracts";
import type { ClassificationTier } from "~/shared/governance/query-scope";
import { getLocale, getTranslations } from "~/shared/i18n";
import { useI18n } from "~/shared/i18n/context";
import { t } from "~/shared/i18n/server";
import { resolveHttpRequestId } from "~/shared/observability/request-id.server";
import {
  buildJsonLdBreadcrumbList,
  buildJsonLdDataset,
  buildJsonLdFaqPage,
  getCanonicalUrl,
  getDefaultOgImageUrl,
  getOrigin,
  seoMetaFromLoader,
} from "~/shared/seo";
import { getRouteErrorDisplay } from "~/shared/utils/errors";
import { localizedAssetName } from "~/shared/utils/localized-asset-name";

const aiAccessRequestPayloadSchema = z.object({
  request: metadataAccessRequestSchema,
  genUiDocument: genUiDocumentSchema,
  rationale: z.string().min(1),
});

function buildAiAccessRequestPayload(args: {
  mode: string | null;
  assetId: string;
  asset: NonNullable<ReturnType<typeof getMetadataAsset>>;
  purpose: "analytics" | "marketing" | "operations";
  role: "analyst" | "data_admin" | "engineer";
}) {
  if (args.mode === null) return { status: "idle" as const };

  const rawPayload =
    args.mode === "invalid"
      ? {
          request: {
            assetId: "",
            purpose: "sales-demo",
            role: args.role,
          },
          genUiDocument: {
            version: "draft",
            nodes: [],
          },
          rationale: "",
        }
      : {
          request: {
            assetId: args.assetId,
            purpose: args.purpose,
            role: args.role,
            approved: false,
          },
          genUiDocument: {
            version: "1",
            nodes: [
              {
                type: "metadata-summary-card",
                props: {
                  name: args.asset.name,
                  fqn: args.asset.fqn,
                  owner: args.asset.owner,
                  classification: args.asset.classification,
                  tags: args.asset.tags,
                },
              },
            ],
          },
          rationale: `AI drafted an access request for ${args.asset.name}.`,
        };

  const parsed = aiAccessRequestPayloadSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return {
      status: "invalid" as const,
      query: `Access request for ${args.asset.name}`,
      reason: "AI-generated access request failed validation.",
    };
  }

  return {
    status: "valid" as const,
    ...parsed.data,
  };
}

function latestApplicationForViewer(
  request: Request,
  assetId: string,
  purpose: "analytics" | "marketing" | "operations",
  role: "analyst" | "data_admin" | "engineer"
) {
  const principal = authenticateRequest(request);
  return getLatestAccessApplicationForAsset({
    assetId,
    requesterId: principal.ok ? principal.user.id : `requester:${role}`,
    purpose,
    role,
  });
}

export async function loader({ params, request, context }: LoaderFunctionArgs) {
  return runWithPreviewGovernance(request, context, () =>
    loadMetadataAsset(params.assetId, request)
  );
}

async function loadMetadataAsset(
  assetId: string | undefined,
  request: Request
) {
  if (!assetId) throw new Response("Missing assetId", { status: 400 });

  const packId = parsePackIdFromRequest(request);
  const stored = getMetadataAsset(assetId, packId);
  if (!stored) throw new Response("Asset not found", { status: 404 });
  const locale = await getLocale(request);
  const translations = getTranslations(locale);
  const asset = {
    ...stored,
    name: localizedAssetName(stored, locale),
  };
  const scopeClassifications = resolveScopeClassificationsFromRequest(request);
  if (!scopeClassifications.includes(asset.classification)) {
    const summary: MetadataAssetSummaryContract = {
      id: asset.id,
      name: asset.name,
      description: asset.description,
      assetType: asset.assetType,
      owner: asset.owner,
      department: asset.department,
      tags: asset.tags,
      classification: asset.classification,
      updatedAt: asset.updatedAt,
      fqn: asset.fqn,
    };
    return data({
      accessRestricted: true as const,
      asset: summary,
      packId,
      scopeClassifications,
    });
  }

  const url = new URL(request.url);
  const aiFillMode = url.searchParams.get("aiFill");
  const purpose =
    (url.searchParams.get("purpose") as
      "analytics" | "marketing" | "operations" | null) ?? "analytics";
  const role =
    (url.searchParams.get("role") as
      "analyst" | "data_admin" | "engineer" | null) ?? "analyst";
  const effectivePurpose =
    aiFillMode === "1" && !url.searchParams.has("purpose")
      ? ("marketing" as const)
      : purpose;

  const lineageResult = resolveMetadataLineage(assetId, packId);
  const lineage = lineageResult
    ? {
        ...lineageResult,
        nodes: lineageResult.nodes.map((node) => {
          const linked = getMetadataAsset(node.id, packId);
          return linked
            ? { ...node, label: localizedAssetName(linked, locale) }
            : node;
        }),
        dependencyOrder: lineageResult.dependencyOrder.map((node) => {
          const linked = getMetadataAsset(node.id, packId);
          return linked
            ? { ...node, label: localizedAssetName(linked, locale) }
            : node;
        }),
      }
    : null;
  const policyDecision = evaluateMetadataAccess({
    assetId,
    purpose: effectivePurpose,
    role,
    packId,
  });

  const auth = authenticateRequest(request);
  const signedIn = auth.ok;
  const authRole = auth.ok ? auth.user.authRole : null;
  const catAudience = url.searchParams.get("catAudience");
  const externalPartnerView =
    catAudience === "external-partners" &&
    Boolean(asset.publicPartnerApiProfile);
  const purposeRoleComboBlocked = isMetadataPurposeRoleComboBlocked(
    policyDecision,
    {
      signedIn,
      classification: asset.classification,
      hasAggregateCatalogProfile: Boolean(asset.aggregateCatalogProfile),
    }
  );
  const permissionLines = resolveAssetPermissionPreviewLines({
    asset,
    policyDecision,
    signedIn,
    authRole,
    simulatedRole: role,
    purpose: effectivePurpose,
  });
  const loginNext = `${url.pathname}${url.search}`;

  const genUiDocument = buildDetailGenUiDocument({
    name: asset.name,
    fqn: asset.fqn,
    owner: asset.owner,
    classification: asset.classification,
    tags: asset.tags,
    columns: externalPartnerView ? [] : (asset.columns ?? []),
    maskFields: policyDecision.mask_fields,
    lineageNodes: externalPartnerView ? [] : (lineage?.nodes ?? []),
    lineageEdges: externalPartnerView ? [] : (lineage?.edges ?? []),
    lineageDependencyOrder: externalPartnerView
      ? []
      : (lineage?.dependencyOrder ?? []),
    lineageCycleError: externalPartnerView
      ? null
      : (lineage?.cycleError ?? null),
    permissionPreview: externalPartnerView
      ? undefined
      : {
          documentationKey: permissionLines.documentation,
          dataAccessKey: permissionLines.dataAccess,
          currentKey: permissionLines.current,
          showDemoSignInCta: !signedIn && isDemoLoginEnabled(),
          loginNext,
          ...(purposeRoleComboBlocked
            ? {
                blockedPurpose: effectivePurpose,
                blockedRole: role,
                blockedReason: policyDecision.reasons[0],
              }
            : {}),
        },
  });
  const aiAccessRequest = buildAiAccessRequestPayload({
    mode: aiFillMode,
    assetId,
    asset,
    purpose: effectivePurpose,
    role,
  });

  const existingApplication = latestApplicationForViewer(
    request,
    assetId,
    effectivePurpose,
    role
  );

  const origin = getOrigin(request);
  const canonical = getCanonicalUrl(request);
  const title = `${asset.name} · Portal`;
  const description = asset.description;
  const faqItems = [
    {
      question: `Who owns ${asset.name}?`,
      answer: asset.owner
        ? `${asset.owner} owns this asset.`
        : "This asset has no assigned owner yet.",
    },
    {
      question: "Can I query it now?",
      answer:
        asset.classification === "public"
          ? "Public classification — still request access in this showcase."
          : `${asset.classification} data needs an access request before use.`,
    },
    {
      question: "How do I request access?",
      answer:
        "Choose purpose and role on this page, submit, then track the request in My requests.",
    },
  ];
  const structuredData = [
    buildJsonLdDataset({
      url: canonical,
      name: asset.name,
      description: asset.description,
      identifier: asset.id,
      dateModified: asset.updatedAt,
      creator: asset.owner || undefined,
      isAccessibleForFree: asset.classification === "public",
    }),
    buildJsonLdFaqPage(canonical, faqItems),
    buildJsonLdBreadcrumbList(origin, [
      { name: t(translations, "app.title"), path: "/" },
      { name: t(translations, "metadata.page.title"), path: "/metadata" },
      { name: asset.name, path: `/metadata/${asset.id}` },
    ]),
  ];

  return data({
    asset,
    genUiDocument,
    policyDecision,
    role,
    purpose: effectivePurpose,
    packId,
    aiAccessRequest,
    existingApplication,
    externalPartnerView,
    signedIn,
    purposeRoleComboBlocked,
    title,
    description,
    canonical,
    image: getDefaultOgImageUrl(origin),
    locale: "zh_TW",
    structuredData,
  });
}

export const meta: MetaFunction<typeof loader> = ({ data }) =>
  seoMetaFromLoader(data, { type: "article" });

function actionError(request: Request, message: string, httpStatus: number) {
  return data(
    {
      ok: false,
      message,
      status: undefined as AccessRequestLifecycleStatus | undefined,
      requestId: undefined as string | undefined,
      correlationId: resolveHttpRequestId(request),
    },
    { status: httpStatus }
  );
}

export async function action({ params, request, context }: ActionFunctionArgs) {
  return runWithPreviewGovernance(request, context, () =>
    submitMetadataAssetRequest(params.assetId, request, context)
  );
}

async function submitMetadataAssetRequest(
  assetId: string | undefined,
  request: Request,
  context: unknown
) {
  const limited = rejectIfRateLimited(request, "governanceWrite");
  if (limited) {
    return actionError(request, "Too many requests", 429);
  }

  const auth = authenticateRequest(request);
  if (!auth.ok) {
    return actionError(request, auth.error, auth.status);
  }

  if (!assetId) {
    return actionError(request, "Missing assetId", 400);
  }

  const form = await request.formData();
  if (form.get("intent") !== "access-request") {
    return actionError(request, "Unknown intent", 400);
  }

  const purpose = form.get("purpose");
  const roleRaw = form.get("role");
  const approved = form.get("approved") === "true";
  const asDraft = form.get("asDraft") === "true";

  if (
    purpose !== "analytics" &&
    purpose !== "marketing" &&
    purpose !== "operations"
  ) {
    return actionError(request, "Invalid purpose", 400);
  }

  const role =
    roleRaw === "analyst" || roleRaw === "data_admin" || roleRaw === "engineer"
      ? roleRaw
      : auth.user.opaRole;

  const packId = parsePackIdFromRequest(request);

  const result = await submitMetadataAccessRequestAsync(
    {
      assetId,
      purpose,
      role,
      requesterId: auth.user.id,
      approved: asDraft ? false : approved,
      asDraft,
      packId,
    },
    context
  );

  if (!result.ok) {
    return actionError(request, result.error, result.status);
  }

  return data({
    ok: true,
    message: `Request ${result.data.status} (audit: ${result.data.auditLogged})`,
    status: result.data.status,
    requestId: result.data.requestId,
  });
}

function MetadataAssetDetailSkeleton({ label }: { label: string }) {
  return (
    <div className="space-y-6" role="status" aria-label={label}>
      <Skeleton className="h-4 w-48" />
      <Skeleton className="h-40 w-full rounded-2xl" />
      <Skeleton className="h-56 w-full rounded-2xl" />
      <Skeleton className="h-24 w-full rounded-2xl" />
      <Skeleton className="h-32 w-full rounded-2xl" />
    </div>
  );
}

function isAccessRestrictedLoaderData(
  value: ReturnType<typeof useLoaderData<typeof loader>>
): value is {
  accessRestricted: true;
  asset: MetadataAssetSummaryContract;
  packId: string;
  scopeClassifications: ClassificationTier[];
} {
  return (
    typeof value === "object" &&
    value !== null &&
    "accessRestricted" in value &&
    value.accessRestricted === true
  );
}

export default function MetadataAssetPage() {
  const loaderData = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const { t } = useI18n();
  if (isAccessRestrictedLoaderData(loaderData)) {
    return (
      <MetadataAssetAccessRestrictedView
        asset={loaderData.asset}
        packId={loaderData.packId}
        scopeClassifications={loaderData.scopeClassifications}
      />
    );
  }
  const {
    asset,
    genUiDocument,
    policyDecision,
    role,
    purpose,
    aiAccessRequest,
    existingApplication,
    externalPartnerView,
    signedIn,
    purposeRoleComboBlocked,
  } = loaderData;
  // Only show the skeleton when navigating to a *different* asset — same-page
  // context (purpose/role, confirm=1) changes stay fully interactive.
  const isLoadingDifferentAsset =
    navigation.state === "loading" &&
    navigation.location?.pathname.startsWith("/metadata/") === true &&
    navigation.location.pathname !== `/metadata/${asset.id}`;

  if (isLoadingDifferentAsset) {
    return <MetadataAssetDetailSkeleton label={t("metadata.asset.loading")} />;
  }

  return (
    <MetadataAssetDetailView
      asset={asset}
      genUiDocument={genUiDocument}
      policyDecision={policyDecision}
      role={role}
      purpose={purpose}
      aiAccessRequest={aiAccessRequest}
      existingApplication={existingApplication}
      externalPartnerView={externalPartnerView}
      signedIn={signedIn}
      purposeRoleComboBlocked={purposeRoleComboBlocked}
      submitResult={
        actionData
          ? {
              ok: actionData.ok,
              message: actionData.message,
              status: actionData.status,
              requestId: actionData.requestId,
            }
          : undefined
      }
    />
  );
}

/** Route-level error state — asset not found / unexpected errors (T-186 #3). */
export function ErrorBoundary() {
  const { t, locale } = useI18n();
  const error = useRouteError();
  const { title, message, statusCode } = getRouteErrorDisplay(error, locale);
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  return (
    <ErrorBoundaryFallback
      title={notFound ? t("metadata.asset.notFound.title") : title}
      message={notFound ? t("metadata.asset.notFound.body") : message}
      statusCode={statusCode}
    >
      <Button asChild>
        <Link to="/metadata">{t("metadata.asset.notFound.action")}</Link>
      </Button>
    </ErrorBoundaryFallback>
  );
}
