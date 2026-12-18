import { Button } from "~/components/ui/Button";
import { API_AUDIT, API_METADATA_ACCESS_REQUESTS } from "~/shared/api/paths";
import { governanceExportFilename } from "~/shared/governance/governance-export";
import { useI18n } from "~/shared/i18n/context";

type GovernanceExportKind = "audit" | "access";

type GovernanceExportActionsProps = {
  kind: GovernanceExportKind;
  /** Access export: limit to pending queue (reviewers). */
  pendingOnly?: boolean;
  className?: string;
};

function buildExportHref(
  kind: GovernanceExportKind,
  format: "csv" | "json",
  pendingOnly?: boolean
): string {
  if (kind === "audit") {
    const params = new URLSearchParams({ format, limit: "500" });
    return `${API_AUDIT}?${params.toString()}`;
  }
  const params = new URLSearchParams({ format });
  if (pendingOnly) params.set("pendingOnly", "1");
  return `${API_METADATA_ACCESS_REQUESTS}?${params.toString()}`;
}

export function GovernanceExportActions({
  kind,
  pendingOnly,
  className,
}: GovernanceExportActionsProps) {
  const { t } = useI18n();
  return (
    <div
      className={className}
      data-testid={`governance-export-${kind}`}
      role="group"
      aria-label={t("governance.export.aria")}
    >
      <div className="flex flex-wrap gap-space-8">
        <Button asChild size="sm" variant="outline">
          <a
            href={buildExportHref(kind, "json", pendingOnly)}
            download={governanceExportFilename(kind, "json")}
            data-testid={`governance-export-${kind}-json`}
          >
            {t("governance.export.json")}
          </a>
        </Button>
        <Button asChild size="sm" variant="outline">
          <a
            href={buildExportHref(kind, "csv", pendingOnly)}
            download={governanceExportFilename(kind, "csv")}
            data-testid={`governance-export-${kind}-csv`}
          >
            {t("governance.export.csv")}
          </a>
        </Button>
      </div>
    </div>
  );
}
