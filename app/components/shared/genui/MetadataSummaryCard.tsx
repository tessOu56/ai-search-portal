import { Badge } from "~/components/ui/Badge";
import { Panel } from "~/components/ui/Panel";
import { useI18n } from "~/shared/i18n/context";

export type MetadataSummaryCardProps = {
  name: string;
  fqn: string;
  owner: string;
  classification: string;
  tags: string[];
  accessBlocked?: boolean;
};

/**
 * Asset summary: title + access state + FQN/tags.
 * Owner/classification live once in the Data contract card (not duplicated here).
 */
export function MetadataSummaryCard({
  name,
  fqn,
  classification,
  tags,
  accessBlocked = false,
}: MetadataSummaryCardProps) {
  const { t } = useI18n();
  const needsRequest =
    classification === "PII" || classification === "confidential";
  const accessState = accessBlocked
    ? t("metadata.summary.access.blocked")
    : needsRequest
      ? t("metadata.summary.access.needsRequest")
      : t("metadata.summary.access.browsable");
  return (
    <Panel data-testid="metadata-summary-card">
      <div className="flex flex-wrap items-baseline gap-space-8">
        <h1 className="font-display text-type-32 font-medium text-foreground">
          {name}
        </h1>
        <Badge
          variant={accessBlocked || needsRequest ? "secondary" : "outline"}
          data-testid="asset-access-state"
        >
          {accessState}
        </Badge>
      </div>
      <p className="mt-space-8 text-type-14 text-muted-foreground">
        <span className="font-medium text-foreground">
          {t("metadata.summary.fqn")}:
        </span>{" "}
        {fqn}
        {tags.length > 0 ? ` · ${tags.join(" · ")}` : null}
      </p>
    </Panel>
  );
}
