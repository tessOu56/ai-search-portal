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
};

/**
 * Dynamic 3-line permission preview + internal policy simulator disclaimer.
 */
export function MetadataPermissionPreviewCard({
  documentationKey,
  dataAccessKey,
  currentKey,
  showDemoSignInCta = false,
  loginNext,
}: MetadataPermissionPreviewCardProps) {
  const { t } = useI18n();
  return (
    <Panel data-testid="metadata-permission-preview">
      <h2 className="text-type-16 font-semibold text-foreground">
        {t("metadata.asset.permission.title")}
      </h2>
      <dl className="mt-space-12 space-y-space-8 text-type-14">
        <div>
          <dt className="font-medium text-foreground">
            {t("metadata.asset.permission.line.documentation")}
          </dt>
          <dd className="text-muted-foreground">{t(documentationKey)}</dd>
        </div>
        <div>
          <dt className="font-medium text-foreground">
            {t("metadata.asset.permission.line.data")}
          </dt>
          <dd className="text-muted-foreground">{t(dataAccessKey)}</dd>
        </div>
        <div>
          <dt className="font-medium text-foreground">
            {t("metadata.asset.permission.line.current")}
          </dt>
          <dd className="text-muted-foreground">{t(currentKey)}</dd>
        </div>
      </dl>
      <p
        className="mt-space-12 text-type-12 text-muted-foreground"
        data-testid="metadata-policy-simulator-disclaimer"
      >
        {t("metadata.asset.permission.simulatorDisclaimer")}
      </p>
      {showDemoSignInCta && loginNext ? (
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
