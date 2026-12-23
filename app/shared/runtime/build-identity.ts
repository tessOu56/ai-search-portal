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

export type CommitShaEnv = {
  vercelGitCommitSha?: string;
  commitSha?: string;
  githubSha?: string;
};

export function resolveCommitShaFromEnv(env: CommitShaEnv): string {
  const sha =
    env.vercelGitCommitSha?.trim() ||
    env.commitSha?.trim() ||
    env.githubSha?.trim();
  return sha && sha.length > 0 ? sha : "dev";
}

/** Resolve SHA + test/production surface from build-time env. No URLs. */
export function resolveBuildIdentity(env: BuildIdentityEnv): BuildIdentity {
  const commitSha = resolveCommitShaFromEnv({ commitSha: env.commitSha });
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

/**
 * Prefer the SHA baked at build. If that is `dev` (Git deploy missed
 * VERCEL_GIT_COMMIT_SHA), fall back to runtime platform env.
 */
export function resolveRuntimeCommitSha(): string {
  const baked = readDefinedSha();
  if (baked !== "dev") return baked;
  return resolveCommitShaFromEnv({
    vercelGitCommitSha: process.env.VERCEL_GIT_COMMIT_SHA,
    commitSha: process.env.COMMIT_SHA,
    githubSha: process.env.GITHUB_SHA,
  });
}

export function shortCommitSha(sha: string): string {
  if (sha === "dev") return sha;
  return sha.length > 7 ? sha.slice(0, 7) : sha;
}
