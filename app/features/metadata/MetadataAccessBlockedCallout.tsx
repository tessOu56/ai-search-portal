import { Link, useSearchParams } from "react-router";

import { Button } from "~/components/ui/Button";
import { Callout } from "~/components/ui/Callout";
import { PRODUCT_TABLE_LINK_CLASS } from "~/lib/experience-nav";
import { useI18n } from "~/shared/i18n/context";
import { buildReturnToCatalogHref } from "~/shared/navigation";

type MetadataAccessBlockedCalloutProps = {
  purpose: string;
  role: string;
  primaryReason?: string;
};

function buildAllowedComboHref(purpose: string, role: string): string {
  const sp = new URLSearchParams();
  sp.set("purpose", purpose);
  sp.set("role", role);
  return `?${sp.toString()}`;
}

/**
 * Shared blocked-state messaging for permission preview + access request panel.
 */
export function MetadataAccessBlockedCallout({
  purpose,
  role,
  primaryReason,
}: MetadataAccessBlockedCalloutProps) {
  const { t } = useI18n();
  const [searchParams] = useSearchParams();
  const catalogHref = buildReturnToCatalogHref(
    searchParams,
    searchParams.get("pack") ?? "metalcraft-studio"
  );
  const allowedComboHref = buildAllowedComboHref("analytics", "data_admin");

  return (
    <Callout
      tone="warning"
      role="status"
      data-testid="metadata-access-blocked-callout"
    >
      <p className="font-medium text-foreground">
        {t("metadata.access.blocked.title", { purpose, role })}
      </p>
      {primaryReason ? (
        <p className="mt-space-4 text-type-14 text-muted-foreground">
          {primaryReason}
        </p>
      ) : (
        <p className="mt-space-4 text-type-14 text-muted-foreground">
          {t("metadata.access.policy.deny")}
        </p>
      )}
      <p className="mt-space-4 text-type-14 text-muted-foreground">
        {t("metadata.access.policy.deny.next")}
      </p>
      <div className="mt-space-8 flex flex-wrap gap-space-8">
        <Button asChild size="sm" variant="outline">
          <Link to={allowedComboHref}>
            {t("metadata.access.policy.deny.tryAllowed")}
          </Link>
        </Button>
        <Button asChild size="sm" variant="ghost">
          <Link to={catalogHref} className={PRODUCT_TABLE_LINK_CLASS}>
            {t("metadata.access.policy.deny.browseCatalog")}
          </Link>
        </Button>
      </div>
    </Callout>
  );
}
