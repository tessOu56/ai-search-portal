import { createRequestHandler } from "react-router";

import { evaluateEdgeGuard, serveWithAnonymousCache } from "./edge-guard";

declare module "react-router" {
  export interface AppLoadContext {
    cloudflare: {
      env: Env;
      ctx: ExecutionContext;
    };
  }
}

const requestHandler = createRequestHandler(
  // Vite / Cloudflare plugin resolves this virtual module at build time.
  // @ts-expect-error virtual:react-router/server-build
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE
);

export default {
  async fetch(request, env, ctx) {
    const guard = evaluateEdgeGuard(request);
    if (guard.action === "block") {
      return guard.response;
    }

    const runHandler = () =>
      requestHandler(request, {
        cloudflare: { env, ctx },
      });

    return serveWithAnonymousCache(request, ctx, runHandler);
  },
} satisfies ExportedHandler<Env>;
