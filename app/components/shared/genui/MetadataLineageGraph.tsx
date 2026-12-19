import { Link } from "react-router";

import { useI18n } from "~/shared/i18n/context";

export type MetadataLineageGraphProps = {
  nodes: { id: string; label: string; type: string }[];
  edges: { source: string; target: string }[];
  dependencyOrder?: { id: string; label: string; type: string }[];
  cycleError?: { message: string; nodeIds: string[] } | null;
  themeMode?: "light" | "dark";
};

export function MetadataLineageGraph({
  nodes,
  edges,
  dependencyOrder = [],
  cycleError = null,
}: MetadataLineageGraphProps) {
  const { t } = useI18n();
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const cycleLabels = cycleError?.nodeIds.map(
    (nodeId) => nodeMap.get(nodeId)?.label ?? nodeId
  );

  return (
    <div className="rounded-[var(--radius)] border border-border bg-card p-space-16">
      <h3 className="mb-space-16 text-type-14 font-semibold">
        {t("metadata.lineage.title")}
      </h3>
      {cycleError ? (
        <div
          className="border-destructive/40 bg-destructive/10 mb-space-16 rounded-[var(--radius)] border p-space-16 text-type-14 text-destructive"
          role="alert"
        >
          <p className="font-medium">{t("metadata.lineage.cycle")}</p>
          <p>{cycleError.message}</p>
          {cycleLabels && cycleLabels.length > 0 ? (
            <p className="mt-space-4">
              {t("metadata.lineage.affected")}: {cycleLabels.join(", ")}
            </p>
          ) : null}
        </div>
      ) : null}
      {!cycleError && dependencyOrder.length > 0 ? (
        <div className="mb-space-16 rounded-[var(--radius)] border border-border bg-background p-space-16 text-type-14">
          <p className="mb-space-8 font-medium">
            {t("metadata.lineage.dependencyOrder")}
          </p>
          <ol className="list-decimal space-y-space-4 pl-space-16 text-muted-foreground">
            {dependencyOrder.map((node) => (
              <li key={node.id}>
                <Link
                  to={`/metadata/${node.id}`}
                  className="font-medium text-primary hover:underline"
                >
                  {node.label}
                </Link>{" "}
                <span className="text-type-12">({node.type})</span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
      <ul className="flex flex-col gap-space-8 text-type-14">
        {edges.map((edge) => {
          const source = nodeMap.get(edge.source);
          const target = nodeMap.get(edge.target);
          if (!source || !target) return null;
          return (
            <li
              key={`${edge.source}-${edge.target}`}
              className="flex flex-wrap items-center gap-space-8"
            >
              <Link
                to={`/metadata/${edge.source}`}
                className="font-medium text-primary hover:underline"
              >
                {source.label}
              </Link>
              <span className="text-muted-foreground" aria-hidden>
                →
              </span>
              <Link
                to={`/metadata/${edge.target}`}
                className="font-medium text-primary hover:underline"
              >
                {target.label}
              </Link>
              <span className="rounded-[var(--radius-sm)] bg-muted px-space-8 py-space-2 text-type-12 text-muted-foreground">
                {source.type} → {target.type}
              </span>
            </li>
          );
        })}
      </ul>
      {edges.length === 0 ? (
        <p className="text-type-14 text-muted-foreground">
          {t("metadata.lineage.emptyEdges")}
        </p>
      ) : null}
    </div>
  );
}
