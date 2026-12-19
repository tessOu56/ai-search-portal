import type { GenUiDocumentContract } from "~/shared/contracts";
import {
  genUiDocumentSchema,
  lineageGraphPropsSchema,
  metadataColumnsTablePropsSchema,
  metadataPermissionPreviewPropsSchema,
  metadataSummaryCardPropsSchema,
} from "~/shared/contracts";

import { MetadataColumnsTable } from "./MetadataColumnsTable";
import { MetadataLineageGraph } from "./MetadataLineageGraph";
import { MetadataPermissionPreviewCard } from "./MetadataPermissionPreviewCard";
import { MetadataSummaryCard } from "./MetadataSummaryCard";

const NODE_LINEAGE_GRAPH = "data-lineage-graph";
const NODE_COLUMNS_TABLE = "metadata-columns-table";
const NODE_SUMMARY_CARD = "metadata-summary-card";
const NODE_PERMISSION_PREVIEW = "metadata-permission-preview";

export type GenUiRendererProps = {
  document: GenUiDocumentContract;
};

function nodeRenderKey(type: string, index: number): string {
  return `${type}-${index}`;
}

export function GenUiRenderer({ document }: GenUiRendererProps) {
  const parsed = genUiDocumentSchema.safeParse(document);
  if (!parsed.success) {
    return (
      <p className="text-sm text-destructive" role="alert">
        Invalid GenUI document
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {parsed.data.nodes.map((node, index) => {
        if (node.type === NODE_LINEAGE_GRAPH) {
          const props = lineageGraphPropsSchema.safeParse(node.props);
          if (!props.success) return null;
          return (
            <MetadataLineageGraph
              key={nodeRenderKey(node.type, index)}
              nodes={props.data.nodes}
              edges={props.data.edges}
              dependencyOrder={props.data.dependencyOrder}
              cycleError={props.data.cycleError}
              themeMode={props.data.themeMode}
            />
          );
        }
        if (node.type === NODE_COLUMNS_TABLE) {
          const props = metadataColumnsTablePropsSchema.safeParse(node.props);
          if (!props.success) return null;
          return (
            <MetadataColumnsTable
              key={nodeRenderKey(node.type, index)}
              columns={props.data.columns}
              maskFields={props.data.maskFields}
            />
          );
        }
        if (node.type === NODE_PERMISSION_PREVIEW) {
          const props = metadataPermissionPreviewPropsSchema.safeParse(
            node.props
          );
          if (!props.success) return null;
          return (
            <MetadataPermissionPreviewCard
              key={nodeRenderKey(node.type, index)}
              {...props.data}
            />
          );
        }
        if (node.type === NODE_SUMMARY_CARD) {
          const props = metadataSummaryCardPropsSchema.safeParse(node.props);
          if (!props.success) return null;
          return (
            <MetadataSummaryCard
              key={nodeRenderKey(node.type, index)}
              {...props.data}
            />
          );
        }
        return null;
      })}
    </div>
  );
}

export function buildLineageGenUiDocument(args: {
  nodes: { id: string; label: string; type: string }[];
  edges: { source: string; target: string }[];
  dependencyOrder?: { id: string; label: string; type: string }[];
  cycleError?: { message: string; nodeIds: string[] } | null;
  assetId: string;
}): GenUiDocumentContract {
  return genUiDocumentSchema.parse({
    version: "1",
    nodes: [
      {
        type: NODE_LINEAGE_GRAPH,
        props: {
          nodes: args.nodes,
          edges: args.edges,
          dependencyOrder: args.dependencyOrder,
          cycleError: args.cycleError,
          themeMode: "dark",
        },
      },
    ],
  });
}

export function buildDetailGenUiDocument(args: {
  name: string;
  fqn: string;
  owner: string;
  classification: string;
  tags: string[];
  columns: {
    name: string;
    dataType: string;
    description?: string;
    tags?: string[];
    sensitive?: boolean;
  }[];
  maskFields: string[];
  lineageNodes: { id: string; label: string; type: string }[];
  lineageEdges: { source: string; target: string }[];
  lineageDependencyOrder?: { id: string; label: string; type: string }[];
  lineageCycleError?: { message: string; nodeIds: string[] } | null;
  permissionPreview?: {
    documentationKey: string;
    dataAccessKey: string;
    currentKey: string;
    showDemoSignInCta?: boolean;
    loginNext?: string;
    blockedPurpose?: string;
    blockedRole?: string;
    blockedReason?: string;
  };
}): GenUiDocumentContract {
  return genUiDocumentSchema.parse({
    version: "1",
    nodes: [
      {
        type: NODE_SUMMARY_CARD,
        props: {
          name: args.name,
          fqn: args.fqn,
          owner: args.owner,
          classification: args.classification,
          tags: args.tags,
        },
      },
      ...(args.permissionPreview
        ? [
            {
              type: NODE_PERMISSION_PREVIEW,
              props: args.permissionPreview,
            },
          ]
        : []),
      ...(args.columns.length > 0
        ? [
            {
              type: NODE_COLUMNS_TABLE,
              props: {
                columns: args.columns,
                maskFields: args.maskFields,
              },
            },
          ]
        : []),
      {
        type: NODE_LINEAGE_GRAPH,
        props: {
          nodes: args.lineageNodes,
          edges: args.lineageEdges,
          dependencyOrder: args.lineageDependencyOrder,
          cycleError: args.lineageCycleError,
          themeMode: "dark",
        },
      },
    ],
  });
}
