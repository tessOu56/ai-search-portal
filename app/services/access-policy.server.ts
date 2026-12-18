import { randomUUID } from "node:crypto";

import type { PolicyDecisionContract } from "@ai-search-portal/contracts";
import { policyDecisionSchema } from "@ai-search-portal/contracts";
import { evaluateAccessPolicy } from "@ai-search-portal/governance-domain";

import {
  createAccessApplication,
  createAccessApplicationAsync,
} from "~/services/access-request-store.server";
import {
  appendAuditEvent,
  appendAuditEventAsync,
} from "~/services/audit-log.server";
import { getMetadataAsset } from "~/services/metadata.server";

export type EvaluateAccessInput = {
  assetId: string;
  purpose: "analytics" | "marketing" | "operations";
  role?: "analyst" | "data_admin" | "engineer";
  packId?: string;
};

export function evaluateMetadataAccess(
  params: EvaluateAccessInput
): PolicyDecisionContract {
  const asset = getMetadataAsset(params.assetId, params.packId);
  if (!asset) {
    throw new Error("Asset not found");
  }

  const role = params.role ?? "analyst";
  const partial = evaluateAccessPolicy({
    user: { role },
    purpose: params.purpose,
    dataset: {
      classification: asset.classification,
      fields: (asset.columns ?? []).map((c) => ({
        name: c.name,
        sensitive: c.sensitive,
      })),
    },
  });

  return policyDecisionSchema.parse({
    ...partial,
    decision_id: randomUUID(),
  });
}

function persistAccessApplication(
  args: Parameters<typeof createAccessApplication>[0]
) {
  createAccessApplication(args);
}

function submitDraftAccessRequest(args: {
  assetId: string;
  purpose: EvaluateAccessInput["purpose"];
  role?: EvaluateAccessInput["role"];
  packId?: string;
  requesterId?: string;
  decision: PolicyDecisionContract;
}) {
  const requestId = randomUUID();
  const asset = getMetadataAsset(args.assetId, args.packId);
  const role = args.role ?? "analyst";
  const requesterId = args.requesterId ?? `requester:${role}`;
  if (!asset) {
    return {
      ok: false as const,
      status: 404,
      error: "Asset not found",
      decision: args.decision,
    };
  }
  persistAccessApplication({
    id: requestId,
    assetId: args.assetId,
    assetName: asset.name,
    purpose: args.purpose,
    role,
    requesterId,
    status: "draft",
    owner: asset.owner,
    decision: args.decision,
    termsAccepted: asset.termsOfUse,
  });
  return {
    ok: true as const,
    status: 201,
    data: {
      requestId,
      status: "draft" as const,
      decision: args.decision,
      auditLogged: false,
    },
  };
}

async function submitDraftAccessRequestAsync(
  args: {
    assetId: string;
    purpose: EvaluateAccessInput["purpose"];
    role?: EvaluateAccessInput["role"];
    packId?: string;
    requesterId?: string;
    decision: PolicyDecisionContract;
  },
  context?: unknown
) {
  const requestId = randomUUID();
  const asset = getMetadataAsset(args.assetId, args.packId);
  const role = args.role ?? "analyst";
  const requesterId = args.requesterId ?? `requester:${role}`;
  if (!asset) {
    return {
      ok: false as const,
      status: 404,
      error: "Asset not found",
      decision: args.decision,
    };
  }
  await createAccessApplicationAsync(
    {
      id: requestId,
      assetId: args.assetId,
      assetName: asset.name,
      purpose: args.purpose,
      role,
      requesterId,
      status: "draft",
      owner: asset.owner,
      decision: args.decision,
      termsAccepted: asset.termsOfUse,
    },
    context
  );
  return {
    ok: true as const,
    status: 201,
    data: {
      requestId,
      status: "draft" as const,
      decision: args.decision,
      auditLogged: false,
    },
  };
}

export function submitMetadataAccessRequest(args: {
  assetId: string;
  purpose: EvaluateAccessInput["purpose"];
  role?: EvaluateAccessInput["role"];
  approved?: boolean;
  packId?: string;
  requesterId?: string;
  /** When true, persist as draft without submitting for approval. */
  asDraft?: boolean;
}) {
  const decision = evaluateMetadataAccess({
    assetId: args.assetId,
    purpose: args.purpose,
    role: args.role,
    packId: args.packId,
  });

  if (args.asDraft) {
    return submitDraftAccessRequest({
      assetId: args.assetId,
      purpose: args.purpose,
      role: args.role,
      packId: args.packId,
      requesterId: args.requesterId,
      decision,
    });
  }

  if (decision.need_approval && !args.approved) {
    return {
      ok: false as const,
      status: 422,
      error: "Human approval required",
      decision,
    };
  }

  if (!decision.allow && !decision.need_approval) {
    return {
      ok: false as const,
      status: 403,
      error: "Access denied by policy",
      decision,
    };
  }

  const status =
    decision.need_approval && args.approved
      ? ("pending_approval" as const)
      : decision.allow
        ? ("approved" as const)
        : ("denied" as const);

  const requestId = randomUUID();
  const asset = getMetadataAsset(args.assetId, args.packId);
  const role = args.role ?? "analyst";
  const requesterId = args.requesterId ?? `requester:${role}`;

  if (asset) {
    persistAccessApplication({
      id: requestId,
      assetId: args.assetId,
      assetName: asset.name,
      purpose: args.purpose,
      role,
      requesterId,
      status,
      owner: asset.owner,
      decision,
      termsAccepted: asset.termsOfUse,
    });
  }

  // auditLogged = 事件真實寫入與否（原為空頭布林，2026-07-09 起實作最小落盤）。
  const auditLogged = decision.require_audit
    ? appendAuditEvent({
        action: "access_request.submit",
        actor: { role, id: requesterId },
        resource: { type: "metadata_asset", id: args.assetId },
        decisionId: decision.decision_id,
        requestId,
        outcome: status,
        requireAudit: decision.require_audit,
        reasons: decision.reasons,
      }) !== null
    : false;

  return {
    ok: true as const,
    status: 202,
    data: {
      requestId,
      status,
      decision,
      auditLogged,
    },
  };
}

export async function submitMetadataAccessRequestAsync(
  args: {
    assetId: string;
    purpose: EvaluateAccessInput["purpose"];
    role?: EvaluateAccessInput["role"];
    approved?: boolean;
    packId?: string;
    requesterId?: string;
    asDraft?: boolean;
  },
  context?: unknown
) {
  const decision = evaluateMetadataAccess({
    assetId: args.assetId,
    purpose: args.purpose,
    role: args.role,
    packId: args.packId,
  });

  if (args.asDraft) {
    return submitDraftAccessRequestAsync(
      {
        assetId: args.assetId,
        purpose: args.purpose,
        role: args.role,
        packId: args.packId,
        requesterId: args.requesterId,
        decision,
      },
      context
    );
  }

  if (decision.need_approval && !args.approved) {
    return {
      ok: false as const,
      status: 422,
      error: "Human approval required",
      decision,
    };
  }

  if (!decision.allow && !decision.need_approval) {
    return {
      ok: false as const,
      status: 403,
      error: "Access denied by policy",
      decision,
    };
  }

  const status =
    decision.need_approval && args.approved
      ? ("pending_approval" as const)
      : decision.allow
        ? ("approved" as const)
        : ("denied" as const);

  const requestId = randomUUID();
  const asset = getMetadataAsset(args.assetId, args.packId);
  const role = args.role ?? "analyst";
  const requesterId = args.requesterId ?? `requester:${role}`;

  if (asset) {
    await createAccessApplicationAsync(
      {
        id: requestId,
        assetId: args.assetId,
        assetName: asset.name,
        purpose: args.purpose,
        role,
        requesterId,
        status,
        owner: asset.owner,
        decision,
        termsAccepted: asset.termsOfUse,
      },
      context
    );
  }

  const auditLogged = decision.require_audit
    ? (await appendAuditEventAsync(
        {
          action: "access_request.submit",
          actor: { role, id: requesterId },
          resource: { type: "metadata_asset", id: args.assetId },
          decisionId: decision.decision_id,
          requestId,
          outcome: status,
          requireAudit: decision.require_audit,
          reasons: decision.reasons,
        },
        context
      )) !== null
    : false;

  return {
    ok: true as const,
    status: 202,
    data: {
      requestId,
      status,
      decision,
      auditLogged,
    },
  };
}
