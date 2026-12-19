import { Badge } from "~/components/ui/Badge";
import { Panel } from "~/components/ui/Panel";
import { useI18n } from "~/shared/i18n/context";

export type MetadataSummaryCardProps = {
  name: string;
  fqn: string;
  owner: string;
  classification: string;
  tags: string[];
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
}: MetadataSummaryCardProps) {
  const { t } = useI18n();
  const needsRequest =
    classification === "PII" || classification === "confidential";
  const accessState = needsRequest
    ? t("metadata.summary.access.needsRequest")
    : t("metadata.summary.access.browsable");
  return (
    <Panel data-testid="metadata-summary-card">
      <div className="flex flex-wrap items-baseline gap-space-8">
        <h2 className="text-type-16 font-semibold text-foreground">{name}</h2>
        <Badge
          variant={needsRequest ? "secondary" : "outline"}
          data-testid="asset-access-state"
        >
          {accessState}
        </Badge>
      </div>
      <div className="mt-3 space-y-2 text-sm text-muted-foreground">
        <p>
          <span className="font-medium text-foreground">
            {t("metadata.summary.fqn")}:
          </span>{" "}
          {fqn}
        </p>
        <div className="flex flex-wrap gap-1">
          {tags.map((tag) => (
            <Badge key={tag} variant="secondary" className="text-xs">
              {tag}
            </Badge>
          ))}
        </div>
      </div>
    </Panel>
  );
}
