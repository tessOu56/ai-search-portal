import { cloudflare } from "@cloudflare/vite-plugin";
import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";

import { sentryUploadEnabled } from "./app/lib/monitoring/env.ts";
import { resolveCommitShaFromEnv } from "./app/shared/runtime/build-identity.ts";

function resolveBuildCommitSha(): string {
  return resolveCommitShaFromEnv({
    vercelGitCommitSha: process.env.VERCEL_GIT_COMMIT_SHA,
    commitSha: process.env.COMMIT_SHA,
    githubSha: process.env.GITHUB_SHA,
  });
}

function resolveDeploySurface(useCloudflare: boolean): "test" | "production" {
  if (process.env.VERCEL === "1" || process.env.VERCEL_ENV) return "test";
  if (useCloudflare && process.env.CI === "true") return "production";
  return "test";
}

export default defineConfig((config) => {
  const isTest = config.mode === "test" || process.env.VITEST;
  const useNodeBuild = process.env.BUILD_TARGET === "node";
  const useCloudflare = !isTest && !useNodeBuild;
  const uploadSentry = !isTest && sentryUploadEnabled();
  const commitSha = resolveBuildCommitSha();
  const deploySurface = resolveDeploySurface(useCloudflare);
  const sentryConfig = {
    org: process.env.SENTRY_ORG,
    project: process.env.SENTRY_PROJECT,
    authToken: process.env.SENTRY_AUTH_TOKEN,
    sourcemaps: {
      filesToDeleteAfterUpload: ["./build/**/*.map"],
    },
  };
  return {
    ...(uploadSentry ? { sentryConfig } : {}),
    define: {
      __WORKERS_RUNTIME__: JSON.stringify(useCloudflare),
      __BUILD_COMMIT_SHA__: JSON.stringify(commitSha),
      __DEPLOY_SURFACE__: JSON.stringify(deploySurface),
    },
    resolve: {
      tsconfigPaths: true,
    },
    build: {
      sourcemap: uploadSentry ? ("hidden" as const) : false,
    },
    plugins: [
      ...(useCloudflare
        ? [cloudflare({ viteEnvironment: { name: "ssr" } })]
        : []),
      // React Router plugin is disabled in test so app/test/setup.ts can import
      // msw/server without triggering the framework server-only check.
      ...(isTest ? [] : [reactRouter()]),
    ],
    // @is_tess/components dist uses extensionless `./ux` re-exports that Node ESM
    // rejects when left external — bundle into SSR (also pulls tokens CSS deps).
    ssr: {
      noExternal: ["@is_tess/components", "@is_tess/tokens"],
    },
    test: {
      globals: true,
      include: [
        "app/**/*.{test,spec}.{ts,tsx}",
        "scripts/**/*.test.ts",
        "workers/**/*.test.ts",
      ],
      exclude: process.env.VITEST_INCLUDE_REPRO
        ? []
        : ["**/*.harness.test.ts"],
      environment: "jsdom",
      environmentOptions: {
        jsdom: { url: "http://localhost" },
      },
      setupFiles: ["./app/test/setup.ts"],
      css: true,
      reporters:
        process.env.CI === "true"
          ? [
              "default",
              ["json", { outputFile: "reports/vitest-results.json" }],
              ["junit", { outputFile: "reports/junit.xml" }],
            ]
          : ["default"],
      coverage: {
        provider: "v8",
        reporter: ["text", "text-summary", "json-summary"],
        reportsDirectory: "./coverage",
        all: true,
        include: ["app/**/*.{ts,tsx}"],
        exclude: [
          "app/**/*.{test,spec}.{ts,tsx}",
          "app/test/**",
          "app/entry.client.tsx",
          "app/entry.server.tsx",
        ],
      },
    },
  };
});