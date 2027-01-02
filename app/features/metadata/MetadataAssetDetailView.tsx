import { FormField } from "@is_tess/components";
import { lazy, Suspense, useRef } from "react";
import { Link, useFetcher, useSearchParams, useSubmit } from "react-router";

import { AggregateCatalogProfileCard } from "./AggregateCatalogProfileCard";
import { resolveMetadataAccessEligibility } from "./metadata-access-eligibility";
import { MetadataAccessBlockedCallout } from "./MetadataAccessBlockedCallout";
import { PublicPartnerApiProfilePanel } from "./PublicPartnerApiProfilePanel";

const AiFallbackPanel = lazy(async () => {
  const mod = await import("~/components/shared/chat/AiFallbackPanel");
  return { default: mod.AiFallbackPanel };
});
import { ApiErrorDiagnostics } from "~/components/shared/diagnostics/ApiErrorDiagnostics";
import { GenUiRenderer, MetadataSummaryCard } from "~/components/shared/genui";
import { AccessRequestLifecycleStepper } from "~/components/shared/governance";
import { Badge } from "~/components/ui/Badge";
import { Button } from "~/components/ui/Button";
import { Panel } from "~/components/ui/Panel";
import { Select } from "~/components/ui/Select";
import { PRODUCT_TABLE_LINK_CLASS } from "~/lib/experience-nav";
import type {
  AccessApplicationContract,
  GenUiDocumentContract,
  MetadataAssetDetailContract,
  PolicyDecisionContract,
} from "~/shared/contracts";
import { isPendingApprovalApplication } from "~/shared/governance/access-application-match";
import { useI18n } from "~/shared/i18n/context";
import {
  buildCrossPageContractAttrs,
  buildReturnToCatalogHref,
  myApisHighlightHref,
} from "~/shared/navigation";
import { cn } from "~/shared/utils/cn";

const AI_BADGE_KEY = "metadata.access.ai.badge";

function purposeOptions(t: (key: string) => string) {
  return [
    { value: "analytics", label: t("metadata.access.purpose.analytics") },
    { value: "marketing", label: t("metadata.access.purpose.marketing") },
    { value: "operations", label: t("metadata.access.purpose.operations") },
  ];
}

function roleOptions(t: (key: string) => string) {
  return [
    { value: "analyst", label: t("metadata.access.role.analyst") },
    { value: "engineer", label: t("metadata.access.role.engineer") },
    { value: "data_admin", label: t("metadata.access.role.dataAdmin") },
  ];
}

export type MetadataAssetSubmitResult = {
  ok: boolean;
  message: string;
  requestId?: string;
  /** HTTP correlation id when the Remix action fails (distinct from access-application requestId). */
  correlationId?: string;
  status?: string;
};

export type MetadataAssetDetailProps = {
  asset: MetadataAssetDetailContract;
  genUiDocument: GenUiDocumentContract;
  policyDecision: PolicyDecisionContract;
  role: string;
  purpose: string;
  aiAccessRequest: AiAccessRequestState;
  /** Most recent application by this requester on this asset (lifecycle stepper). */
  existingApplication?: AccessApplicationContract | null;
  externalPartnerView?: boolean;
  signedIn?: boolean;
  purposeRoleComboBlocked?: boolean;
  /** No-JS fallback submit result (real actionData); fetcher.data wins when present. */
  submitResult?: MetadataAssetSubmitResult;
};

type AiAccessRequestState =
  | { status: "idle" }
  | {
      status: "valid";
      request: {
        assetId: string;
        purpose: "analytics" | "marketing" | "operations";
        role?: "analyst" | "data_admin" | "engineer";
        approved?: boolean;
      };
      genUiDocument: GenUiDocumentContract;
      rationale: string;
    }
  | { status: "invalid"; query: string; reason: string };

function buildConfirmHref(
  purpose: string,
  role: string,
  confirm: boolean,
  options?: { aiFill?: boolean }
): string {
  const sp = new URLSearchParams();
  sp.set("purpose", purpose);
  sp.set("role", role);
  if (confirm) sp.set("confirm", "1");
  if (options?.aiFill) sp.set("aiFill", "1");
  return `?${sp.toString()}`;
}

function humanPolicySummary(
  decision: PolicyDecisionContract,
  t: (key: string) => string
): string {
  if (decision.need_approval) return t("metadata.access.policy.needApproval");
  if (decision.allow) return t("metadata.access.policy.allow");
  return t("metadata.access.policy.deny");
}

/** Approve-outcome deep link into My APIs (requester view) — T-186 #5. */
function ApprovedTrackingLink({ requestId }: { requestId: string }) {
  const { t } = useI18n();
  return (
    <p className="text-sm">
      <Link
        to={myApisHighlightHref(requestId)}
        className={PRODUCT_TABLE_LINK_CLASS}
      >
        {t("nav.my-requests.view")}
      </Link>
    </p>
  );
}

function SubmitResultBanner({
  result,
}: {
  result?: MetadataAssetSubmitResult;
}) {
  const { t } = useI18n();
  if (!result) return null;
  if (!result.ok && result.correlationId) {
    return (
      <ApiErrorDiagnostics
        message={result.message}
        requestId={result.correlationId}
      />
    );
  }
  return (
    <div className="space-y-2">
      <p
        className={
          result.ok
            ? "text-sm font-medium text-foreground"
            : "text-sm text-destructive"
        }
        role="status"
      >
        {result.message}
      </p>
      {result.ok ? (
        <p className="text-sm">
          <Link
            to="/my-apis?sessionRole=requester"
            className={PRODUCT_TABLE_LINK_CLASS}
          >
            {t("nav.my-requests.track")}
          </Link>
          {" · "}
          <Link
            to="/access-requests/review?sessionRole=owner"
            className={PRODUCT_TABLE_LINK_CLASS}
          >
            {t("my-apis.reviewQueue")}
          </Link>
        </p>
      ) : null}
      {result.ok && result.status === "approved" && result.requestId ? (
        <ApprovedTrackingLink requestId={result.requestId} />
      ) : null}
    </div>
  );
}

/** GET-driven purpose/role selector — writes to the URL so decisions stay shareable (T-186 #1). */
function AccessContextForm({
  purpose,
  role,
}: {
  purpose: string;
  role: string;
}) {
  const { t } = useI18n();
  const submit = useSubmit();
  const formRef = useRef<HTMLFormElement>(null);
  const [searchParams] = useSearchParams();
  const packParam = searchParams.get("pack");
  const aiFillParam = searchParams.get("aiFill");
  const catQ = searchParams.get("catQ");
  const catType = searchParams.get("catType");
  const catScope = searchParams.get("catScope");
  const catPack = searchParams.get("catPack");
  const catPage = searchParams.get("catPage");
  const catTask = searchParams.get("catTask");
  const catAudience = searchParams.get("catAudience");
  const catIntent = searchParams.get("catIntent");

  function submitContext() {
    if (formRef.current) void submit(formRef.current, { method: "get" });
  }

  return (
    <Panel>
      <div className="mb-3 space-y-1">
        <h2 className="text-type-16 font-semibold text-foreground">
          {t("metadata.access.context.title")}
        </h2>
        <p className="text-type-14 text-muted-foreground">
          {t("metadata.access.context.desc")}
        </p>
      </div>
      <div>
        <form
          ref={formRef}
          method="get"
          className="flex flex-wrap items-end gap-space-16"
          aria-label={t("metadata.access.context.title")}
        >
          {packParam ? (
            <input type="hidden" name="pack" value={packParam} />
          ) : null}
          {aiFillParam ? (
            <input type="hidden" name="aiFill" value={aiFillParam} />
          ) : null}
          {catQ ? <input type="hidden" name="catQ" value={catQ} /> : null}
          {catType ? (
            <input type="hidden" name="catType" value={catType} />
          ) : null}
          {catScope ? (
            <input type="hidden" name="catScope" value={catScope} />
          ) : null}
          {catPack ? (
            <input type="hidden" name="catPack" value={catPack} />
          ) : null}
          {catPage ? (
            <input type="hidden" name="catPage" value={catPage} />
          ) : null}
          {catTask ? (
            <input type="hidden" name="catTask" value={catTask} />
          ) : null}
          {catAudience ? (
            <input type="hidden" name="catAudience" value={catAudience} />
          ) : null}
          {catIntent ? (
            <input type="hidden" name="catIntent" value={catIntent} />
          ) : null}
          <FormField
            id="access-context-purpose"
            label={t("metadata.access.purpose")}
            aiFilled={Boolean(aiFillParam)}
            aiBadgeLabel={t(AI_BADGE_KEY)}
          >
            <Select
              id="access-context-purpose"
              name="purpose"
              defaultValue={purpose}
              className="w-full"
              options={purposeOptions(t)}
              onValueChange={submitContext}
            />
          </FormField>
          <FormField
            id="access-context-role"
            label={t("metadata.access.role")}
            aiFilled={Boolean(aiFillParam)}
            aiBadgeLabel={t(AI_BADGE_KEY)}
          >
            <Select
              id="access-context-role"
              name="role"
              defaultValue={role}
              className="w-full"
              options={roleOptions(t)}
              onValueChange={submitContext}
            />
          </FormField>
          <noscript>
            <Button type="submit" size="sm" variant="outline">
              {t("metadata.access.update")}
            </Button>
          </noscript>
        </form>
      </div>
    </Panel>
  );
}

function AccessRequestCta({
  matchingPending,
  canRequest,
  purpose,
  role,
  requestLabel,
  t,
}: {
  matchingPending: AccessApplicationContract | null;
  canRequest: boolean;
  purpose: string;
  role: string;
  assetName: string;
  requestLabel: string;
  t: (key: string, vars?: Record<string, string>) => string;
}) {
  const [searchParams] = useSearchParams();
  const catalogHref = buildReturnToCatalogHref(
    searchParams,
    searchParams.get("pack") ?? "metalcraft-studio"
  );
  if (matchingPending) {
    return (
      <Button asChild variant="secondary">
        <Link
          to={myApisHighlightHref(matchingPending.id)}
          data-testid="access-view-pending-request"
        >
          {t("metadata.access.request.submittedPending", { purpose })}
        </Link>
      </Button>
    );
  }
  if (canRequest) {
    return (
      <Button asChild>
        <Link
          to={buildConfirmHref(purpose, role, true)}
          data-testid="access-request-cta"
        >
          {t("metadata.access.request.ctaPurpose", { purpose })}
        </Link>
      </Button>
    );
  }
  const allowedComboHref = buildConfirmHref("analytics", "data_admin", false);
  return (
    <div className="space-y-space-8" data-testid="access-denied-next">
      <Button type="button" disabled>
        {requestLabel}
      </Button>
      <p className="text-type-14 text-muted-foreground">
        {t("metadata.access.policy.deny")}
      </p>
      <p className="text-type-14 text-muted-foreground">
        {t("metadata.access.policy.deny.next")}
      </p>
      <div className="flex flex-wrap gap-space-8">
        <Button asChild size="sm" variant="outline">
          <Link to={allowedComboHref}>
            {t("metadata.access.policy.deny.tryAllowed")}
          </Link>
        </Button>
        <Button asChild size="sm" variant="ghost">
          <Link to={catalogHref}>
            {t("metadata.access.policy.deny.browseCatalog")}
          </Link>
        </Button>
      </div>
    </div>
  );
}

function AccessPolicyVsRequestBlock({
  policyDecision,
  purpose,
  role,
  matchingPending,
  existingApplication,
  t,
}: {
  policyDecision: PolicyDecisionContract;
  purpose: string;
  role: string;
  matchingPending: AccessApplicationContract | null;
  existingApplication?: AccessApplicationContract | null;
  t: (key: string, vars?: Record<string, string>) => string;
}) {
  return (
    <div
      className="mb-3 space-y-2 text-type-14"
      data-testid="access-policy-vs-request"
    >
      <p className="text-muted-foreground">
        <span className="font-medium text-foreground">
          {t("metadata.access.policy.ruleLabel")}:
        </span>{" "}
        {policyDecision.need_approval
          ? t("metadata.access.policy.rule.needsReview")
          : policyDecision.allow
            ? t("metadata.access.policy.rule.allow")
            : t("metadata.access.policy.rule.deny")}
        {policyDecision.reasons[0] ? ` — ${policyDecision.reasons[0]}` : ""}
      </p>
      <p className="text-muted-foreground">
        <span className="font-medium text-foreground">
          {t("metadata.access.request.yourRequest")}:
        </span>{" "}
        {matchingPending
          ? t("metadata.access.request.statusPending", {
              purpose,
              date: new Date(matchingPending.updatedAt).toLocaleDateString(),
            })
          : existingApplication
            ? t("metadata.access.request.statusNamed", {
                purpose: existingApplication.purpose,
                status: existingApplication.status,
              })
            : t("metadata.access.request.statusNone", { purpose, role })}
      </p>
    </div>
  );
}

function AccessRequestConfirmForm({
  policyDecision,
  purpose,
  role,
  fetcher,
  busy,
  t,
}: {
  policyDecision: PolicyDecisionContract;
  purpose: string;
  role: string;
  fetcher: ReturnType<typeof useFetcher<MetadataAssetSubmitResult>>;
  busy: boolean;
  t: (key: string) => string;
}) {
  return (
    <div className="space-y-3 rounded-lg border border-border p-4">
      <p className="text-sm font-medium">
        {policyDecision.need_approval
          ? t("metadata.access.confirmHitl")
          : t("metadata.access.confirmGeneric")}
      </p>
      {policyDecision.need_approval ? (
        <ul className="list-inside list-disc text-sm text-muted-foreground">
          {policyDecision.reasons.map((r) => (
            <li key={`confirm-${r}`}>{r}</li>
          ))}
        </ul>
      ) : null}
      <fetcher.Form method="post" className="flex flex-wrap gap-space-8">
        <input type="hidden" name="intent" value="access-request" />
        <input type="hidden" name="purpose" value={purpose} />
        <input type="hidden" name="role" value={role} />
        <input type="hidden" name="approved" value="true" />
        <Button type="submit" disabled={busy}>
          {busy
            ? t("metadata.access.submitting")
            : t("metadata.access.confirm")}
        </Button>
        <Button
          type="submit"
          name="asDraft"
          value="true"
          variant="outline"
          disabled={busy}
        >
          {t("metadata.access.saveDraft")}
        </Button>
        <Button asChild variant="ghost">
          <Link to={buildConfirmHref(purpose, role, false)}>
            {t("metadata.access.cancel")}
          </Link>
        </Button>
      </fetcher.Form>
    </div>
  );
}

function AccessRequestPanel({
  policyDecision,
  role,
  purpose,
  assetName,
  existingApplication,
  submitResult,
  purposeRoleComboBlocked = false,
}: {
  policyDecision: PolicyDecisionContract;
  role: string;
  purpose: string;
  assetName: string;
  existingApplication?: AccessApplicationContract | null;
  submitResult?: MetadataAssetSubmitResult;
  purposeRoleComboBlocked?: boolean;
}) {
  // URL-driven HITL step (not useState) so E2E / dual-path work without waiting on hydration.
  const { t } = useI18n();
  const [searchParams] = useSearchParams();
  const showConfirm = searchParams.get("confirm") === "1";
  const { canRequest } = resolveMetadataAccessEligibility(policyDecision);
  const blocked = Boolean(purposeRoleComboBlocked);
  const fetcher = useFetcher<MetadataAssetSubmitResult>();
  const effectiveResult = fetcher.data ?? submitResult;
  const busy = fetcher.state !== "idle";
  const submitted = Boolean(effectiveResult?.ok);
  const phase = submitted ? "done" : showConfirm ? "confirm" : "cta";
  const requestLabel = t("metadata.access.request");
  const matchingPending =
    existingApplication && isPendingApprovalApplication(existingApplication)
      ? existingApplication
      : null;
  return (
    <Panel>
      <div className="mb-3 space-y-1">
        <h2 className="text-type-16 font-semibold text-foreground">
          {t("metadata.access.request.title")}
        </h2>
      </div>
      {blocked ? (
        <MetadataAccessBlockedCallout
          purpose={purpose}
          role={role}
          primaryReason={policyDecision.reasons[0]}
        />
      ) : (
        <AccessPolicyVsRequestBlock
          policyDecision={policyDecision}
          purpose={purpose}
          role={role}
          matchingPending={matchingPending}
          existingApplication={existingApplication}
          t={t}
        />
      )}
      <div className="space-y-4">
        <SubmitResultBanner result={effectiveResult} />

        {phase === "cta" && !blocked ? (
          <AccessRequestCta
            matchingPending={matchingPending}
            canRequest={canRequest}
            purpose={purpose}
            role={role}
            assetName={assetName}
            requestLabel={requestLabel}
            t={t}
          />
        ) : null}

        {phase === "confirm" ? (
          <AccessRequestConfirmForm
            policyDecision={policyDecision}
            purpose={purpose}
            role={role}
            fetcher={fetcher}
            busy={busy}
            t={t}
          />
        ) : null}
      </div>
    </Panel>
  );
}

function AiAccessRequestPanel({
  aiAccessRequest,
  policyDecision,
  submitResult,
}: {
  aiAccessRequest: Exclude<AiAccessRequestState, { status: "idle" }>;
  policyDecision: PolicyDecisionContract;
  submitResult?: MetadataAssetSubmitResult;
}) {
  const { t } = useI18n();
  const [searchParams] = useSearchParams();
  const showConfirm = searchParams.get("confirm") === "1";
  const fetcher = useFetcher<MetadataAssetSubmitResult>();
  const effectiveResult = fetcher.data ?? submitResult;
  const busy = fetcher.state !== "idle";
  const submitted = Boolean(effectiveResult?.ok);

  if (aiAccessRequest.status === "invalid") {
    return (
      <div className="space-y-4">
        <Suspense fallback={null}>
          <AiFallbackPanel query={aiAccessRequest.query} types={["Dataset"]} />
        </Suspense>
        <p className="text-sm text-muted-foreground" role="alert">
          {aiAccessRequest.reason}
        </p>
      </div>
    );
  }

  const requestRole = aiAccessRequest.request.role ?? "analyst";
  const { canRequest } = resolveMetadataAccessEligibility(policyDecision);

  return (
    <Panel>
      <div className="mb-3 space-y-1">
        <h2 className="text-type-16 font-semibold text-foreground">
          {t("metadata.access.ai.title")}
        </h2>
        <p className="text-type-14 text-muted-foreground">
          {t("metadata.access.ai.desc")}
        </p>
      </div>
      <div className="space-y-4">
        <SubmitResultBanner result={effectiveResult} />

        <div className="rounded-lg border border-border p-4">
          <p className="mb-3 text-sm text-muted-foreground">
            {aiAccessRequest.rationale}
          </p>
          <GenUiRenderer document={aiAccessRequest.genUiDocument} />
        </div>

        <div className="flex flex-wrap gap-space-8">
          <Badge variant="secondary">
            {t("metadata.access.badge.purpose")}:{" "}
            {aiAccessRequest.request.purpose}
          </Badge>
          <Badge variant="outline">
            {t("metadata.access.badge.role")}: {requestRole}
          </Badge>
        </div>

        {submitted ? null : !showConfirm ? (
          canRequest ? (
            <Button asChild>
              <Link
                to={buildConfirmHref(
                  aiAccessRequest.request.purpose,
                  requestRole,
                  true,
                  { aiFill: true }
                )}
              >
                {t("metadata.access.ai.review")}
              </Link>
            </Button>
          ) : (
            <Button type="button" disabled>
              {t("metadata.access.ai.review")}
            </Button>
          )
        ) : (
          <div className="space-y-3 rounded-lg border border-border p-4">
            <p className="text-sm font-medium">
              {t("metadata.access.ai.confirmTitle")}
            </p>
            {policyDecision.need_approval ? (
              <ul className="list-inside list-disc text-sm text-muted-foreground">
                {policyDecision.reasons.map((r) => (
                  <li key={`ai-confirm-${r}`}>{r}</li>
                ))}
              </ul>
            ) : null}
            <fetcher.Form method="post" className="space-y-3">
              <input type="hidden" name="intent" value="access-request" />
              <input type="hidden" name="approved" value="true" />
              <div className="flex flex-wrap gap-space-16">
                <FormField
                  id="ai-request-purpose"
                  label={t("metadata.access.purpose")}
                  aiFilled
                  aiBadgeLabel={t(AI_BADGE_KEY)}
                  className="w-40"
                >
                  <Select
                    id="ai-request-purpose"
                    name="purpose"
                    defaultValue={aiAccessRequest.request.purpose}
                    className="w-full"
                    options={purposeOptions(t)}
                  />
                </FormField>
                <FormField
                  id="ai-request-role"
                  label={t("metadata.access.role")}
                  aiFilled
                  aiBadgeLabel={t(AI_BADGE_KEY)}
                  className="w-40"
                >
                  <Select
                    id="ai-request-role"
                    name="role"
                    defaultValue={requestRole}
                    className="w-full"
                    options={roleOptions(t)}
                  />
                </FormField>
              </div>
              <div className="flex flex-wrap gap-space-8">
                <Button type="submit" disabled={busy}>
                  {busy
                    ? t("metadata.access.submitting")
                    : t("metadata.access.ai.confirm")}
                </Button>
                <Button asChild variant="outline">
                  <Link
                    to={buildConfirmHref(
                      aiAccessRequest.request.purpose,
                      requestRole,
                      false,
                      { aiFill: true }
                    )}
                  >
                    {t("metadata.access.cancel")}
                  </Link>
                </Button>
              </div>
            </fetcher.Form>
          </div>
        )}
      </div>
    </Panel>
  );
}

function DatasetCatalogProfileCard({
  asset,
  accessBlocked,
}: {
  asset: MetadataAssetDetailContract;
  accessBlocked: boolean;
}) {
  const { t } = useI18n();
  const profile = asset.datasetCatalogProfile;
  if (!profile) return null;
  return (
    <Panel data-testid="dataset-catalog-profile">
      <h2 className="text-type-16 font-semibold text-foreground">
        {t("metadata.datasetProfile.title")}
      </h2>
      <p className="mt-space-4 text-type-14 text-muted-foreground">
        {t("metadata.datasetProfile.desc")}
      </p>
      <dl className="mt-space-16 grid gap-space-16 sm:grid-cols-2">
        <div>
          <dt className="text-type-12 font-medium text-muted-foreground">
            {t("metadata.datasetProfile.authoritativeTable")}
          </dt>
          <dd className="text-type-14 text-foreground">
            <code className="text-type-13">
              {profile.authoritativeTable.schemaName}.
              {profile.authoritativeTable.tableName}
            </code>
            <p className="mt-space-4 text-muted-foreground">
              {profile.authoritativeTable.fqn}
            </p>
          </dd>
        </div>
        <div>
          <dt className="text-type-12 font-medium text-muted-foreground">
            {t("metadata.datasetProfile.refreshCadence")}
          </dt>
          <dd className="text-type-14 text-foreground">
            {profile.refreshCadence.scheduleLabel}
            <p className="text-muted-foreground">
              {t("metadata.datasetProfile.sla", {
                sla: profile.refreshCadence.slaLabel,
              })}
            </p>
            <p className="text-muted-foreground">
              {t("metadata.datasetProfile.lastRefreshed", {
                at: profile.refreshCadence.lastRefreshedAt,
                job: profile.refreshCadence.provenanceJobId,
              })}
            </p>
          </dd>
        </div>
        <div>
          <dt className="text-type-12 font-medium text-muted-foreground">
            {t("metadata.datasetProfile.rowGrain")}
          </dt>
          <dd className="text-type-14 text-foreground">
            {profile.rowGrain.summary}
            <p className="mt-space-4 text-muted-foreground">
              {t("metadata.datasetProfile.primaryKey", {
                keys: profile.rowGrain.primaryKeyColumns.join(", "),
              })}
            </p>
          </dd>
        </div>
        <div>
          <dt className="text-type-12 font-medium text-muted-foreground">
            {t("metadata.datasetProfile.accessPolicy")}
          </dt>
          <dd className="text-type-14 text-foreground">
            <p>
              {t("metadata.datasetProfile.directQuery", {
                roles: profile.accessPolicy.directQueryRoles.join(", "),
              })}
            </p>
            <p className="mt-space-4">
              {t("metadata.datasetProfile.requestRequired", {
                roles: profile.accessPolicy.requestRequiredRoles.join(", "),
              })}
            </p>
            {accessBlocked ? null : (
              <p className="mt-space-4">
                <Link
                  to={profile.accessPolicy.requestPath}
                  className={PRODUCT_TABLE_LINK_CLASS}
                >
                  {t("metadata.datasetProfile.requestPath")}
                </Link>
              </p>
            )}
            <p className="mt-space-4 text-muted-foreground">
              {profile.accessPolicy.approvalQueueLabel}
            </p>
          </dd>
        </div>
      </dl>
    </Panel>
  );
}

function DataContractCard({ asset }: { asset: MetadataAssetDetailContract }) {
  const { t } = useI18n();
  return (
    <Panel>
      <div className="mb-3 space-y-1">
        <h2 className="text-type-16 font-semibold text-foreground">
          {t("metadata.contract.title")}
        </h2>
        <p className="text-type-14 text-muted-foreground">
          {t("metadata.contract.desc")}
        </p>
      </div>
      <div className="space-y-3 text-sm">
        <p>
          <span className="text-muted-foreground">
            {t("metadata.contract.owner")}:
          </span>{" "}
          {asset.owner ? (
            asset.owner
          ) : (
            <Badge variant="outline">
              {t("metadata.contract.unassignedOwner")}
            </Badge>
          )}
        </p>
        {asset.department && (
          <p>
            <span className="text-muted-foreground">
              {t("metadata.contract.department")}:
            </span>{" "}
            {asset.department}
          </p>
        )}
        <p>
          <span className="text-muted-foreground">
            {t("metadata.contract.classification")}:
          </span>{" "}
          <Badge
            variant={asset.classification === "PII" ? "secondary" : "outline"}
          >
            {asset.classification}
          </Badge>
          {asset.dataContractId ? (
            <span className="ml-2 text-muted-foreground">
              {t("metadata.contract.contractId")}: {asset.dataContractId}
            </span>
          ) : null}
        </p>
        {asset.columns && asset.columns.length > 0 ? (
          <div>
            <p className="mb-1 font-medium">{t("metadata.contract.fields")}</p>
            <ul className="space-y-1 text-muted-foreground">
              {asset.columns.map((col) => (
                <li key={col.name} className="flex flex-wrap gap-space-8">
                  <span className="text-foreground">{col.name}</span>
                  <span>{col.dataType}</span>
                  {col.sensitive ? (
                    <Badge variant="secondary">
                      {t("metadata.contract.sensitiveBadge")}
                    </Badge>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {asset.termsOfUse && asset.termsOfUse.length > 0 ? (
          <div>
            <p className="mb-1 font-medium">{t("metadata.contract.terms")}</p>
            <ul className="list-inside list-disc text-muted-foreground">
              {asset.termsOfUse.map((term) => (
                <li key={term}>{term}</li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-muted-foreground">
            {t("metadata.contract.noTerms")}
          </p>
        )}
      </div>
    </Panel>
  );
}

function AccessPolicyCard({
  policyDecision,
}: {
  policyDecision: PolicyDecisionContract;
}) {
  const { t } = useI18n();
  return (
    <Panel>
      <div className="mb-3 space-y-1">
        <h2 className="text-type-16 font-semibold text-foreground">
          {t("metadata.access.policy.title")}
        </h2>
        <p className="text-type-14 text-muted-foreground">
          {t("metadata.access.policy.desc")}
        </p>
      </div>
      <div className="space-y-4 text-sm">
        <p>{humanPolicySummary(policyDecision, t)}</p>
        <div className="flex flex-wrap gap-space-8">
          <Badge variant={policyDecision.allow ? "default" : "outline"}>
            {t("metadata.policy.allowBadge")}: {String(policyDecision.allow)}
          </Badge>
          <Badge
            variant={policyDecision.need_approval ? "secondary" : "outline"}
          >
            {t("metadata.policy.needApprovalBadge")}:{" "}
            {String(policyDecision.need_approval)}
          </Badge>
          {policyDecision.require_audit ? (
            <Badge variant="outline">{t("metadata.policy.auditBadge")}</Badge>
          ) : null}
        </div>
        {policyDecision.require_audit ? (
          <p className="text-muted-foreground">
            {t("metadata.access.policy.audit")}
          </p>
        ) : null}

        <details
          className={cn(
            "rounded-lg border border-border p-3",
            "[&_summary]:cursor-pointer [&_summary]:select-none"
          )}
          data-testid="policy-debug-drawer"
        >
          <summary className="text-sm font-medium text-muted-foreground">
            {t("metadata.access.policy.debug")}
          </summary>
          <div className="mt-3 space-y-3">
            <p className="text-type-12 text-muted-foreground">
              decision_id: {policyDecision.decision_id}
            </p>
            {policyDecision.mask_fields.length > 0 ? (
              <p className="text-type-12 text-muted-foreground">
                masked fields: {policyDecision.mask_fields.join(", ")}
              </p>
            ) : null}
            <ul className="list-inside list-disc text-muted-foreground">
              {policyDecision.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        </details>
      </div>
    </Panel>
  );
}

function AssetLineageLists({ asset }: { asset: MetadataAssetDetailContract }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap gap-space-16 text-sm">
      <div>
        <h3 className="mb-2 font-medium">{t("metadata.lineage.upstream")}</h3>
        <ul className="space-y-1 text-muted-foreground">
          {asset.upstreamIds.map((id) => (
            <li key={id}>
              <Link to={`/metadata/${id}`} className={PRODUCT_TABLE_LINK_CLASS}>
                {id}
              </Link>
            </li>
          ))}
          {asset.upstreamIds.length === 0 ? (
            <li>{t("metadata.lineage.empty")}</li>
          ) : null}
        </ul>
      </div>
      <div>
        <h3 className="mb-2 font-medium">{t("metadata.lineage.downstream")}</h3>
        <ul className="space-y-1 text-muted-foreground">
          {asset.downstreamIds.map((id) => (
            <li key={id}>
              <Link to={`/metadata/${id}`} className={PRODUCT_TABLE_LINK_CLASS}>
                {id}
              </Link>
            </li>
          ))}
          {asset.downstreamIds.length === 0 ? (
            <li>{t("metadata.lineage.empty")}</li>
          ) : null}
        </ul>
      </div>
    </div>
  );
}

function ExistingApplicationCard({
  application,
}: {
  application: AccessApplicationContract;
}) {
  const { t } = useI18n();
  return (
    <Panel data-testid="existing-application-card">
      <div className="mb-3 space-y-2">
        <h2 className="text-type-16 font-semibold text-foreground">
          {t("metadata.access.existing.title")}
        </h2>
        <p className="text-type-14 text-muted-foreground">
          {t("metadata.access.existing.meta", {
            purpose: application.purpose,
            role: application.role,
            date: new Date(application.createdAt).toLocaleDateString(),
          })}
        </p>
        <AccessRequestLifecycleStepper status={application.status} />
      </div>
      <div>
        <Link
          to={myApisHighlightHref(application.id)}
          className={`text-sm ${PRODUCT_TABLE_LINK_CLASS}`}
        >
          {t("nav.my-requests.view")}
        </Link>
      </div>
    </Panel>
  );
}

function AssetFaqCard({
  asset,
  accessBlocked,
}: {
  asset: MetadataAssetDetailContract;
  accessBlocked: boolean;
}) {
  const { t } = useI18n();
  return (
    <Panel data-testid="asset-faq">
      <h2 className="mb-space-16 text-type-16 font-semibold text-foreground">
        {t("metadata.faq.title")}
      </h2>
      <dl className="space-y-space-16 text-type-14">
        <div>
          <dt className="text-muted-foreground">{t("metadata.faq.owner")}</dt>
          <dd className="text-foreground">
            {asset.owner || t("metadata.faq.ownerUnassigned")}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">
            {t("metadata.faq.queryNow")}
          </dt>
          <dd className="text-foreground">
            {accessBlocked
              ? t("metadata.faq.howRequestBlocked")
              : asset.classification === "public"
                ? t("metadata.faq.queryPublic")
                : t("metadata.faq.queryRestricted", {
                    classification: asset.classification,
                  })}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">
            {t("metadata.faq.howRequest")}
          </dt>
          <dd className="text-foreground">
            {accessBlocked
              ? t("metadata.faq.howRequestBlocked")
              : t("metadata.faq.howRequestBody")}
          </dd>
        </div>
      </dl>
    </Panel>
  );
}

function MetadataBackToCatalog() {
  const { t } = useI18n();
  const [searchParams] = useSearchParams();
  const packId = searchParams.get("pack") ?? undefined;
  return (
    <p className="text-type-14">
      <Link
        to={buildReturnToCatalogHref(searchParams, packId)}
        className={PRODUCT_TABLE_LINK_CLASS}
        data-testid="metadata-back-to-catalog"
      >
        {t("metadata.asset.backToCatalog")}
      </Link>
    </p>
  );
}

export function MetadataAssetDetailView({
  asset,
  genUiDocument,
  policyDecision,
  role,
  purpose,
  aiAccessRequest,
  existingApplication,
  externalPartnerView = false,
  purposeRoleComboBlocked = false,
  submitResult,
}: MetadataAssetDetailProps) {
  const [searchParams] = useSearchParams();
  const packId = searchParams.get("pack") ?? undefined;
  const partnerProfile = asset.publicPartnerApiProfile;
  const showExternalPartner = externalPartnerView && Boolean(partnerProfile);
  const accessBlocked = purposeRoleComboBlocked;
  const contract = buildCrossPageContractAttrs({
    packId,
    assetId: asset.id,
    purpose,
    resultState: "ready",
  });
  return (
    <div
      className="space-y-space-32"
      data-testid="metadata-asset-detail"
      {...contract}
    >
      <MetadataBackToCatalog />
      <MetadataSummaryCard
        name={asset.name}
        fqn={asset.fqn}
        owner={asset.owner}
        classification={asset.classification}
        tags={asset.tags}
        accessBlocked={accessBlocked && !asset.aggregateCatalogProfile}
      />
      {showExternalPartner && partnerProfile ? (
        <PublicPartnerApiProfilePanel
          profile={partnerProfile}
          assetName={asset.name}
        />
      ) : (
        <div className="grid items-start gap-space-32 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)]">
          <div className="space-y-space-32">
            <GenUiRenderer
              document={{
                version: "1",
                nodes: genUiDocument.nodes.filter(
                  (node) => node.type === "metadata-permission-preview"
                ),
              }}
            />

            {asset.aggregateCatalogProfile ? (
              <AggregateCatalogProfileCard
                profile={asset.aggregateCatalogProfile}
              />
            ) : null}

            {genUiDocument.nodes.some(
              (node) =>
                node.type === "metadata-columns-table" ||
                node.type === "data-lineage-graph"
            ) ? (
              <GenUiRenderer
                document={{
                  version: "1",
                  nodes: genUiDocument.nodes.filter(
                    (node) =>
                      node.type === "metadata-columns-table" ||
                      node.type === "data-lineage-graph"
                  ),
                }}
              />
            ) : null}

            <DatasetCatalogProfileCard
              asset={asset}
              accessBlocked={accessBlocked}
            />

            <DataContractCard asset={asset} />

            <AccessContextForm purpose={purpose} role={role} />

            {existingApplication ? (
              <ExistingApplicationCard application={existingApplication} />
            ) : null}

            {aiAccessRequest.status === "idle" ? (
              <AccessRequestPanel
                policyDecision={policyDecision}
                role={role}
                purpose={purpose}
                assetName={asset.name}
                existingApplication={existingApplication}
                submitResult={submitResult}
                purposeRoleComboBlocked={purposeRoleComboBlocked}
              />
            ) : (
              <AiAccessRequestPanel
                aiAccessRequest={aiAccessRequest}
                policyDecision={policyDecision}
                submitResult={submitResult}
              />
            )}

            <AssetLineageLists asset={asset} />
          </div>
          <aside className="space-y-space-32 lg:sticky lg:top-[calc(var(--chrome-topbar,4rem)+1.5rem)]">
            <AccessPolicyCard policyDecision={policyDecision} />
            <AssetFaqCard asset={asset} accessBlocked={accessBlocked} />
          </aside>
        </div>
      )}
    </div>
  );
}
