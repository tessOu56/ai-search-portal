import { authenticateRequest } from "~/services/auth.server";
import { resolveAgentRuntimeUrl } from "~/services/chat-gateway.server";
import type { CatalogTransparencyContext } from "~/shared/governance/catalog-transparency";

export function catalogTransparencyFromRequest(
  request: Request
): CatalogTransparencyContext {
  const auth = authenticateRequest(request);
  const agentDataPlane = resolveAgentRuntimeUrl()
    ? ("live_llm" as const)
    : ("offline_pack" as const);
  if (!auth.ok) {
    return {
      mode: "anonymous",
      authRole: null,
      opaRole: null,
      agentDataPlane,
    };
  }
  return {
    mode: "signed_in",
    authRole: auth.user.authRole,
    opaRole: auth.user.opaRole,
    agentDataPlane,
  };
}
