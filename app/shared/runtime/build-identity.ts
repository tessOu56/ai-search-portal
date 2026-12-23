export type DeploySurface = "test" | "production";

export type BuildIdentity = {
  commitSha: string;
  surface: DeploySurface;
};

export type BuildIdentityEnv = {
  vercel?: string;
  vercelEnv?: string;
  workersRuntime: boolean;
  ci?: string;
  commitSha?: string;
};

/** Resolve SHA + test/production surface from build-time env. No URLs. */
export function resolveBuildIdentity(env: BuildIdentityEnv): BuildIdentity {
  const raw = env.commitSha?.trim();
  const commitSha = raw && raw.length > 0 ? raw : "dev";
  const onVercel = Boolean(env.vercel || env.vercelEnv);
  const surface: DeploySurface =
    onVercel || !(env.workersRuntime && env.ci === "true")
      ? "test"
      : "production";
  return { commitSha, surface };
}

function readDefinedSha(): string {
  return typeof __BUILD_COMMIT_SHA__ === "string" && __BUILD_COMMIT_SHA__
    ? __BUILD_COMMIT_SHA__
    : "dev";
}

function readDefinedSurface(): DeploySurface {
  return __DEPLOY_SURFACE__ === "production" ? "production" : "test";
}

/** Client/server footer identity from Vite `define` (build-time). */
export function getBuildIdentity(): BuildIdentity {
  return {
    commitSha: readDefinedSha(),
    surface: readDefinedSurface(),
  };
}

export function shortCommitSha(sha: string): string {
  if (sha === "dev") return sha;
  return sha.length > 7 ? sha.slice(0, 7) : sha;
}
