import type { AuthRole } from "@ai-search-portal/contracts";
import { useState } from "react";
import {
  Form,
  Link,
  useFetcher,
  useLocation,
  useNavigation,
} from "react-router";

import { ApiErrorDiagnostics } from "~/components/shared/diagnostics/ApiErrorDiagnostics";
import {
  AccessRequestLifecycleStepper,
  GovernanceCursorPagination,
  GovernanceExportActions,
  GovernanceListControls,
} from "~/components/shared/governance";
import { Badge } from "~/components/ui/Badge";
import { Button } from "~/components/ui/Button";
import { Callout } from "~/components/ui/Callout";
import { EmptyState } from "~/components/ui/EmptyState";
import { Panel } from "~/components/ui/Panel";
import { SegmentedNav, SegmentedNavItem } from "~/components/ui/SegmentedNav";
import { Skeleton } from "~/components/ui/Skeleton";
import { PRODUCT_TABLE_LINK_CLASS } from "~/lib/experience-nav";
import { apiMetadataAccessRequestCancel } from "~/shared/api/paths";
import type {
  AccessApplicationContract,
  AccessRequestLifecycleStatus,
  GovernanceListMeta,
  GovernanceSessionRole,
  StructuredApiError,
} from "~/shared/contracts";
import { useI18n } from "~/shared/i18n/context";
import { myApisHighlightHref } from "~/shared/navigation";
import { cn } from "~/shared/utils/cn";

export { myApisHighlightHref };

const STATUS_OK_CLASS = "text-sm font-medium text-foreground";
const STATUS_ERROR_CLASS = "text-sm text-destructive";
const REVIEW_SELECT_CLASS =
  "h-9 rounded-[var(--radius)] border border-input bg-background px-3 text-sm text-foreground";

function StatusMessage({ ok, text }: { ok: boolean; text: string }) {
  return (
    <p className={ok ? STATUS_OK_CLASS : STATUS_ERROR_CLASS} role="status">
      {text}
    </p>
  );
}

export function SessionRoleSwitcher({
  sessionRole,
}: {
  sessionRole: GovernanceSessionRole;
}) {
  const { t } = useI18n();
  const roles: GovernanceSessionRole[] = ["requester", "owner", "admin"];
  return (
    <div
      className="grid gap-stack-dense"
      role="group"
      aria-label={t("session.roleAria")}
    >
      <Callout tone="info">{t("session.demoCallout")}</Callout>
      <div className="flex flex-wrap items-center gap-space-8">
        <span className="text-sm text-muted-foreground">
          {t("session.demoLabel")}
        </span>
        <SegmentedNav aria-label={t("session.roleAria")}>
          {roles.map((role) => (
            <SegmentedNavItem
              key={role}
              asChild
              current={sessionRole === role}
              className="min-w-0 px-stack-dense capitalize sm:min-w-28"
            >
              <Link to={`?sessionRole=${role}`}>{role}</Link>
            </SegmentedNavItem>
          ))}
        </SegmentedNav>
      </div>
    </div>
  );
}

function ApplicationCardSkeleton() {
  return (
    <Panel className="space-y-stack-dense" aria-hidden="true">
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-3 w-1/2" />
      <div className="flex gap-space-8">
        <Skeleton className="h-6 w-20 rounded-[var(--radius-sm)]" />
        <Skeleton className="h-6 w-24 rounded-[var(--radius-sm)]" />
      </div>
    </Panel>
  );
}

function ApplicationCardSkeletonGrid({ rows = 2 }: { rows?: number }) {
  const { t } = useI18n();
  return (
    <div
      className="grid gap-stack sm:grid-cols-2"
      role="status"
      aria-label={t("applications.loading")}
    >
      {Array.from({ length: rows }, (_, index) => (
        <ApplicationCardSkeleton key={index} />
      ))}
    </div>
  );
}

type SubmitDraftFetcherData = { ok: boolean; text: string };
type CancelFetcherData =
  { data: AccessApplicationContract } | { error: string; code?: string };

function isCancelSuccess(
  data: CancelFetcherData | undefined
): data is { data: AccessApplicationContract } {
  return !!data && "data" in data;
}

function ApprovedUsePanel({
  purpose,
  role,
}: {
  purpose: string;
  role: string;
}) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const filter = `purpose=${purpose}&role=${role}`;

  return (
    <div
      className="bg-muted/40 space-y-space-8 rounded-lg border border-border p-space-16"
      data-testid="approved-use-preview"
    >
      <p className="text-type-12 font-medium text-foreground">
        {t("my-apis.use.title")}
      </p>
      <p className="text-type-12 text-muted-foreground">
        {t("my-apis.use.label")}
      </p>
      <pre className="overflow-x-auto font-mono text-type-12 text-foreground">
        {`email: a***@example.com\nphone: ***-***-1234`}
      </pre>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => {
          void navigator.clipboard.writeText(filter).then(
            () => setCopied(true),
            () => setCopied(false)
          );
        }}
      >
        {copied ? t("my-apis.use.copied") : t("my-apis.use.copy-filter")}
      </Button>
    </div>
  );
}

function canShowApprovedUse(app: AccessApplicationContract): boolean {
  return app.status === "approved" || app.permissionStatus === "granted";
}

function ApplicationCardMutations({
  appId,
  canSubmitDraft,
  canCancel,
  busy,
  draftFetcher,
  cancelFetcher,
}: {
  appId: string;
  canSubmitDraft: boolean;
  canCancel: boolean;
  busy: boolean;
  draftFetcher: ReturnType<typeof useFetcher<SubmitDraftFetcherData>>;
  cancelFetcher: ReturnType<typeof useFetcher<CancelFetcherData>>;
}) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center gap-space-8">
      {canSubmitDraft ? (
        <draftFetcher.Form method="post">
          <input type="hidden" name="intent" value="submit-draft" />
          <input type="hidden" name="requestId" value={appId} />
          <Button type="submit" size="sm" disabled={busy}>
            {draftFetcher.state !== "idle"
              ? t("my-apis.submitting")
              : t("my-apis.submit")}
          </Button>
        </draftFetcher.Form>
      ) : null}
      {canCancel ? (
        <cancelFetcher.Form
          method="post"
          action={apiMetadataAccessRequestCancel(appId)}
        >
          <Button type="submit" size="sm" variant="outline" disabled={busy}>
            {cancelFetcher.state !== "idle"
              ? t("my-apis.cancelling")
              : t("my-apis.cancel")}
          </Button>
        </cancelFetcher.Form>
      ) : null}
    </div>
  );
}

function MyApisApplicationCard({
  app,
  highlighted,
}: {
  app: AccessApplicationContract;
  highlighted?: boolean;
}) {
  const { t } = useI18n();
  const draftFetcher = useFetcher<SubmitDraftFetcherData>();
  const cancelFetcher = useFetcher<CancelFetcherData>();
  const busy = draftFetcher.state !== "idle" || cancelFetcher.state !== "idle";

  const canSubmitDraft = app.status === "draft";
  const canCancel = app.status === "draft" || app.status === "pending_approval";

  const cancelResult = cancelFetcher.data;
  const cancelMessage = cancelResult
    ? isCancelSuccess(cancelResult)
      ? `Cancelled — status: ${cancelResult.data.status}`
      : cancelResult.error
    : null;

  return (
    <Panel
      className={cn(
        highlighted &&
          "ring-2 ring-primary ring-offset-2 ring-offset-background"
      )}
      data-testid="my-apis-application-card"
      data-status={app.status}
    >
      <div className="mb-space-8 space-y-space-8">
        {highlighted ? (
          <Badge variant="default" className="w-fit">
            {t("my-apis.justUpdated")}
          </Badge>
        ) : null}
        <h2 className="text-type-16 font-semibold text-foreground">
          <Link to={`/metadata/${app.assetId}`} className="hover:underline">
            {app.assetName}
          </Link>
        </h2>
        <p className="text-type-14 text-muted-foreground">
          {app.purpose} · {app.role}
        </p>
        <AccessRequestLifecycleStepper status={app.status} />
      </div>
      <div className="space-y-stack-dense">
        <div className="flex flex-wrap items-center gap-space-8">
          <Badge variant="outline">status: {app.status}</Badge>
          <Badge
            variant={
              app.permissionStatus === "granted" ? "default" : "secondary"
            }
          >
            permission: {app.permissionStatus}
          </Badge>
        </div>

        {cancelMessage ? (
          <StatusMessage
            ok={isCancelSuccess(cancelResult)}
            text={cancelMessage}
          />
        ) : null}

        {canShowApprovedUse(app) ? (
          <ApprovedUsePanel purpose={app.purpose} role={app.role} />
        ) : null}

        <ApplicationCardMutations
          appId={app.id}
          canSubmitDraft={canSubmitDraft}
          canCancel={canCancel}
          busy={busy}
          draftFetcher={draftFetcher}
          cancelFetcher={cancelFetcher}
        />
      </div>
    </Panel>
  );
}

export function MyApisPanel({
  applications,
  applicationsMeta,
  listError,
  sessionRole,
  loading = false,
  actionMessage,
  highlightId,
}: {
  applications: AccessApplicationContract[];
  applicationsMeta?: GovernanceListMeta;
  listError?: StructuredApiError;
  sessionRole: GovernanceSessionRole;
  loading?: boolean;
  actionMessage?: { ok: boolean; text: string };
  highlightId?: string;
}) {
  const { t } = useI18n();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  return (
    <div className="space-y-section-dense" data-surface="product">
      <div className="flex flex-wrap items-end justify-between gap-stack">
        <div>
          <h1 className="font-display text-type-32 font-medium tracking-tight">
            {t("nav.my-requests")}
          </h1>
          <p className="mt-space-8 text-type-14 text-muted-foreground">
            {t("my-apis.lead")}
          </p>
        </div>
        <div className="flex flex-col items-end gap-space-8">
          <GovernanceExportActions kind="access" />
          <SessionRoleSwitcher sessionRole={sessionRole} />
        </div>
      </div>

      {actionMessage ? <StatusMessage {...actionMessage} /> : null}

      <GovernanceListControls kind="access" />

      {listError ? (
        <ApiErrorDiagnostics
          message={listError.error}
          requestId={listError.requestId}
        />
      ) : null}

      {sessionRole !== "requester" ? (
        <p className="text-sm text-muted-foreground" role="status">
          {t("my-apis.switch")}{" "}
          <Link
            to="/access-requests/review?sessionRole=owner"
            className={PRODUCT_TABLE_LINK_CLASS}
          >
            {t("my-apis.reviewQueue")}
          </Link>
        </p>
      ) : null}

      {sessionRole === "requester" && applications.length > 0 && !loading ? (
        <Form method="post">
          <input type="hidden" name="intent" value="expire-stale" />
          <Button type="submit" size="sm" variant="outline">
            {t("my-apis.expire")}
          </Button>
        </Form>
      ) : null}

      {loading ? (
        <ApplicationCardSkeletonGrid />
      ) : applications.length === 0 ? (
        <div data-testid="my-apis-empty-state">
          <EmptyState
            title={t("my-apis.empty.title")}
            description={t("my-apis.empty.desc")}
            action={
              <Button asChild>
                <Link to="/metadata/tbl-customer-profile">
                  {t("my-apis.empty.action")}
                </Link>
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <ul className="grid gap-stack sm:grid-cols-2">
            {applications.map((app) => (
              <li key={app.id}>
                <MyApisApplicationCard
                  app={app}
                  highlighted={highlightId === app.id}
                />
              </li>
            ))}
          </ul>
          <GovernanceCursorPagination
            pathname={location.pathname}
            searchParams={searchParams}
            meta={applicationsMeta}
          />
        </>
      )}
    </div>
  );
}

type ReviewActionData = {
  ok: boolean;
  text: string;
  requestId?: string;
  status?: AccessRequestLifecycleStatus;
};

function privacyApproveBlocked(
  app: AccessApplicationContract,
  authRole: AuthRole | null
): boolean {
  return Boolean(app.decision?.privacy_review_required) && authRole !== "admin";
}

function AccessReviewRequestCard({
  app,
  canReview,
  reviewerAuthRole,
}: {
  app: AccessApplicationContract;
  canReview: boolean;
  reviewerAuthRole: AuthRole | null;
}) {
  const { t } = useI18n();
  const navigation = useNavigation();
  const busy = navigation.state !== "idle";
  const approveBlocked = privacyApproveBlocked(app, reviewerAuthRole);

  return (
    <Panel data-testid="access-review-card" data-status={app.status}>
      <div className="mb-space-8 space-y-space-8">
        <h2 className="text-type-16 font-semibold text-foreground">
          {app.assetName}
        </h2>
        <p className="text-type-14 text-muted-foreground">
          {app.requesterId} · {app.purpose} · {app.role}
        </p>
        <AccessRequestLifecycleStepper status={app.status} />
      </div>
      <div className="space-y-stack-dense">
        <div className="flex flex-wrap items-center gap-space-8">
          <Badge variant="secondary">{app.status}</Badge>
        </div>

        {approveBlocked ? (
          <Callout
            tone="warning"
            role="status"
            data-testid="access-review-privacy-gate"
          >
            {t("access-review.privacyGate")}
          </Callout>
        ) : null}

        {canReview ? (
          <div className="flex flex-wrap items-center gap-stack-dense">
            <Form method="post" className="inline">
              <input type="hidden" name="requestId" value={app.id} />
              <input type="hidden" name="decision" value="approved" />
              <Button
                type="submit"
                size="sm"
                disabled={busy || approveBlocked}
                data-testid={`access-review-approve-${app.purpose}`}
              >
                {t("access-review.approve")}
              </Button>
            </Form>
            <Form method="post" className="inline">
              <input type="hidden" name="requestId" value={app.id} />
              <input type="hidden" name="decision" value="denied" />
              <Button type="submit" size="sm" variant="outline" disabled={busy}>
                {t("access-review.reject")}
              </Button>
            </Form>
            <Form
              method="post"
              className="flex flex-wrap items-center gap-space-8"
            >
              <input type="hidden" name="requestId" value={app.id} />
              <input type="hidden" name="decision" value="edited" />
              <select
                name="purpose"
                defaultValue={app.purpose}
                aria-label={t("metadata.access.purpose")}
                data-testid="review-edit-purpose"
                className={REVIEW_SELECT_CLASS}
              >
                <option value="analytics">analytics</option>
                <option value="marketing">marketing</option>
                <option value="operations">operations</option>
              </select>
              <select
                name="role"
                defaultValue={app.role}
                aria-label={t("metadata.access.role")}
                data-testid="review-edit-role"
                className={REVIEW_SELECT_CLASS}
              >
                <option value="analyst">analyst</option>
                <option value="engineer">engineer</option>
                <option value="data_admin">data_admin</option>
              </select>
              <Button
                type="submit"
                size="sm"
                variant="secondary"
                disabled={busy}
              >
                {t("access-review.edit")}
              </Button>
            </Form>
          </div>
        ) : null}
      </div>
    </Panel>
  );
}

function AccessReviewActionBanner({
  actionMessage,
}: {
  actionMessage?: ReviewActionData;
}) {
  const { t } = useI18n();
  if (!actionMessage) return null;
  const approvedRequestId =
    actionMessage.ok && actionMessage.status === "approved"
      ? actionMessage.requestId
      : null;
  return (
    <div className="space-y-space-4">
      <StatusMessage {...actionMessage} />
      {approvedRequestId ? (
        <p className="text-sm">
          <Link
            to={myApisHighlightHref(approvedRequestId)}
            className={PRODUCT_TABLE_LINK_CLASS}
          >
            {t("nav.my-requests.view")}
          </Link>
        </p>
      ) : null}
    </div>
  );
}

function AccessReviewPermissionNote({
  canReviewAuth,
  sandboxReview,
}: {
  canReviewAuth: boolean;
  sandboxReview: boolean;
}) {
  const { t } = useI18n();
  if (!canReviewAuth) {
    return (
      <Callout tone="warning" role="status" data-testid="access-review-denied">
        {t("access-review.noPermission")}
      </Callout>
    );
  }
  if (sandboxReview) return null;
  return (
    <p className="text-sm text-muted-foreground" role="status">
      {t("access-review.switch")}{" "}
      <Link
        to="/my-apis?sessionRole=requester"
        className={PRODUCT_TABLE_LINK_CLASS}
      >
        {t("nav.my-requests")}
      </Link>
    </p>
  );
}

function AccessReviewQueueBody({
  loading,
  pending,
  canReview,
  reviewerAuthRole,
}: {
  loading: boolean;
  pending: AccessApplicationContract[];
  canReview: boolean;
  reviewerAuthRole: AuthRole | null;
}) {
  const { t } = useI18n();
  const liveQueue = canReview ? pending : [];
  if (loading) return <ApplicationCardSkeletonGrid rows={1} />;
  if (liveQueue.length === 0) {
    return (
      <div data-testid="access-review-empty-state">
        <EmptyState
          title={t("access-review.empty.title")}
          description={t("access-review.empty.desc")}
          action={
            <div className="flex flex-wrap justify-center gap-space-8">
              <Button asChild>
                <Link to="/metadata">{t("access-review.empty.action")}</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/my-apis?sessionRole=requester">
                  {t("access-review.empty.track")}
                </Link>
              </Button>
            </div>
          }
        />
      </div>
    );
  }
  return (
    <ul className="space-y-stack" data-testid="access-review-queue">
      {liveQueue.map((app) => (
        <li key={app.id}>
          <AccessReviewRequestCard
            app={app}
            canReview={canReview}
            reviewerAuthRole={reviewerAuthRole}
          />
        </li>
      ))}
    </ul>
  );
}

function AccessReviewPublicDemoSection({
  publicDemoPending,
}: {
  publicDemoPending: AccessApplicationContract[];
}) {
  const { t } = useI18n();
  if (publicDemoPending.length === 0) return null;
  return (
    <section
      className="space-y-stack"
      data-testid="access-review-public-demo"
      aria-label={t("access-review.demo.title")}
    >
      <Callout tone="info" role="note">
        {t("access-review.demo.lead")}
      </Callout>
      <ul className="space-y-stack">
        {publicDemoPending.map((app) => (
          <li key={app.id}>
            <AccessReviewRequestCard
              app={app}
              canReview={false}
              reviewerAuthRole={null}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AccessRequestReviewPanel({
  pending,
  publicDemoPending = [],
  sessionRole,
  actionMessage,
  loading = false,
  canReviewAuth = true,
  canExport,
  reviewerAuthRole = null,
}: {
  pending: AccessApplicationContract[];
  /** Logged-out public samples — never the live review queue. */
  publicDemoPending?: AccessApplicationContract[];
  sessionRole: GovernanceSessionRole;
  actionMessage?: ReviewActionData;
  loading?: boolean;
  /** When false, signed-in principal lacks reviewer/admin auth (not sandbox persona). */
  canReviewAuth?: boolean;
  canExport?: boolean;
  reviewerAuthRole?: AuthRole | null;
}) {
  const { t } = useI18n();
  const sandboxReview = sessionRole === "owner" || sessionRole === "admin";
  const canReview = canReviewAuth && sandboxReview;
  const showExport = canExport ?? canReviewAuth;

  return (
    <div className="space-y-section-dense" data-surface="product">
      <div className="flex flex-wrap items-end justify-between gap-stack">
        <div>
          <h1 className="font-display text-type-32 font-medium tracking-tight">
            {t("nav.access-review")}
          </h1>
          <p className="mt-space-8 text-type-14 text-muted-foreground">
            {t("access-review.lead")}
          </p>
        </div>
        <div className="flex flex-col items-end gap-space-8">
          {showExport ? (
            <GovernanceExportActions kind="access" pendingOnly />
          ) : null}
          <SessionRoleSwitcher sessionRole={sessionRole} />
        </div>
      </div>
      <AccessReviewActionBanner actionMessage={actionMessage} />
      <AccessReviewPermissionNote
        canReviewAuth={canReviewAuth}
        sandboxReview={sandboxReview}
      />
      <AccessReviewQueueBody
        loading={loading}
        pending={pending}
        canReview={canReview}
        reviewerAuthRole={reviewerAuthRole}
      />
      <AccessReviewPublicDemoSection publicDemoPending={publicDemoPending} />
    </div>
  );
}
