import { describe, expect, it } from "vitest";

import {
  resolveBuildIdentity,
  resolveCommitShaFromEnv,
  shortCommitSha,
} from "./build-identity";

describe("resolveBuildIdentity", () => {
  it("labels any Vercel build as the test surface", () => {
    expect(
      resolveBuildIdentity({
        vercelEnv: "production",
        workersRuntime: false,
        ci: "true",
        commitSha: "abcdef1234567890",
      }).surface
    ).toBe("test");
    expect(
      resolveBuildIdentity({
        vercel: "1",
        vercelEnv: "preview",
        workersRuntime: false,
        commitSha: "abcdef1234567890",
      }).surface
    ).toBe("test");
  });

  it("labels Cloudflare Workers CI builds as production", () => {
    expect(
      resolveBuildIdentity({
        workersRuntime: true,
        ci: "true",
        commitSha: "deadbeefcafebabe",
      })
    ).toEqual({
      commitSha: "deadbeefcafebabe",
      surface: "production",
    });
  });

  it("labels local and non-CI Workers builds as test", () => {
    expect(
      resolveBuildIdentity({
        workersRuntime: true,
        commitSha: "",
      })
    ).toEqual({ commitSha: "dev", surface: "test" });
  });
});

describe("resolveCommitShaFromEnv", () => {
  it("prefers VERCEL_GIT_COMMIT_SHA over COMMIT_SHA and GITHUB_SHA", () => {
    expect(
      resolveCommitShaFromEnv({
        vercelGitCommitSha: "vercelsha1234567",
        commitSha: "workflowsha1234567",
        githubSha: "githubsha1234567",
      })
    ).toBe("vercelsha1234567");
  });

  it("falls back to COMMIT_SHA then GITHUB_SHA then dev", () => {
    expect(
      resolveCommitShaFromEnv({
        commitSha: "workflowsha1234567",
        githubSha: "githubsha1234567",
      })
    ).toBe("workflowsha1234567");
    expect(resolveCommitShaFromEnv({ githubSha: "githubsha1234567" })).toBe(
      "githubsha1234567"
    );
    expect(resolveCommitShaFromEnv({})).toBe("dev");
  });
});

describe("shortCommitSha", () => {
  it("keeps dev and shortens a full SHA", () => {
    expect(shortCommitSha("dev")).toBe("dev");
    expect(shortCommitSha("abcdef1234567890")).toBe("abcdef1");
  });
});
