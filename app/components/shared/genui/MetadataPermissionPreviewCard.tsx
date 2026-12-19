import { Link } from "react-router";

import { Panel } from "~/components/ui/Panel";
import { loginPath } from "~/shared/api/paths";
import { useI18n } from "~/shared/i18n/context";

export type MetadataPermissionPreviewCardProps = {
  documentationKey: string;
  dataAccessKey: string;
  currentKey: string;
  showDemoSignInCta?: boolean;
  loginNext?: string;
  /** When set, replaces the optimistic “start request” copy with blocked next steps. */
  blockedPurpose?: string;
  blockedRole?: string;
  blockedReason?: string;
};

/**
 * Compact access line under the asset title. Internal simulator copy stays
 * secondary so the first read is whether this identity can use the asset.
 */
export function MetadataPermissionPreviewCard({
  documentationKey,
  dataAccessKey,
  currentKey,
  showDemoSignInCta = false,
  loginNext,
  blockedPurpose,
  blockedRole,
  blockedReason,
}: MetadataPermissionPreviewCardProps) {
  const { t } = useI18n();
  const showBlocked =
    Boolean(blockedPurpose) &&
    Boolean(blockedRole) &&
    currentKey === "metadata.asset.permission.current.comboDenied";
  return (
    <Panel data-testid="metadata-permission-preview">
      <p
        className="text-type-16 text-foreground"
        data-testid="metadata-access-line"
      >
        {t("metadata.detail.accessLine", {
          documentation: t(documentationKey),
          data: t(dataAccessKey),
          current: t(currentKey),
        })}
      </p>
      {showBlocked ? (
        <div
          className="mt-space-16 space-y-space-8 text-type-14"
          data-testid="metadata-permission-blocked-inline"
        >
          <p className="font-medium text-foreground">
            {t("metadata.access.blocked.title", {
              purpose: blockedPurpose ?? "",
              role: blockedRole ?? "",
            })}
          </p>
          <p className="text-muted-foreground">
            {blockedReason ?? t("metadata.access.policy.deny")}
          </p>
          <p className="text-muted-foreground">
            {t("metadata.access.policy.deny.next")}
          </p>
        </div>
      ) : (
        <p
          className="mt-space-8 text-type-12 text-muted-foreground"
          data-testid="metadata-policy-simulator-disclaimer"
        >
          {t("metadata.asset.permission.simulatorDisclaimer")}
        </p>
      )}
      {showDemoSignInCta && loginNext && !showBlocked ? (
        <p className="mt-space-8 text-type-14">
          <Link
            to={loginPath(loginNext)}
            className="font-medium text-primary underline-offset-2 hover:underline"
            data-testid="metadata-permission-demo-sign-in"
          >
            {t("metadata.asset.permission.demoSignInCta")}
          </Link>
        </p>
      ) : null}
    </Panel>
  );
}
