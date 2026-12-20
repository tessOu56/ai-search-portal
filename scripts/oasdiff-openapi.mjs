#!/usr/bin/env node
/**
 * Compare the working OpenAPI spec with the PR base using oasdiff.
 * Additive field changes pass. Breaking changes fail the check.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const currentSpec = path.join(root, "specs/openapi/openapi.yaml");
const OASDIFF_VERSION = "1.46.0";

function run(command, args, options = {}) {
  return spawnSync(command, args, {
    encoding: "utf8",
    ...options,
  });
}

function resolveBaseRef() {
  if (process.env.OASDIFF_BASE_REF) return process.env.OASDIFF_BASE_REF;
  if (process.env.GITHUB_BASE_REF) return `origin/${process.env.GITHUB_BASE_REF}`;
  return "origin/main";
}

function ensureOasdiff() {
  const local = path.join(root, "node_modules/.cache/oasdiff");
  if (fs.existsSync(local)) return local;
  const which = run("bash", ["-lc", "command -v oasdiff"]);
  if (which.status === 0 && which.stdout.trim()) return which.stdout.trim();

  fs.mkdirSync(path.dirname(local), { recursive: true });
  const archive = path.join(os.tmpdir(), `oasdiff_${OASDIFF_VERSION}.tar.gz`);
  const url = `https://github.com/oasdiff/oasdiff/releases/download/v${OASDIFF_VERSION}/oasdiff_${OASDIFF_VERSION}_linux_amd64.tar.gz`;
  const download = run("curl", ["-fsSL", url, "-o", archive]);
  if (download.status !== 0) {
    console.error(download.stderr || "Failed to download oasdiff");
    process.exit(1);
  }
  const extractDir = fs.mkdtempSync(path.join(os.tmpdir(), "oasdiff-"));
  const extract = run("tar", ["-xzf", archive, "-C", extractDir]);
  if (extract.status !== 0) {
    console.error(extract.stderr || "Failed to extract oasdiff");
    process.exit(1);
  }
  const binary = fs
    .readdirSync(extractDir)
    .map((name) => path.join(extractDir, name))
    .find((candidate) => path.basename(candidate) === "oasdiff");
  if (!binary) {
    console.error("oasdiff binary missing from release archive");
    process.exit(1);
  }
  fs.copyFileSync(binary, local);
  fs.chmodSync(local, 0o755);
  return local;
}

const baseRef = resolveBaseRef();
const fetched = run("git", ["fetch", "origin", baseRef.replace(/^origin\//, "")], {
  cwd: root,
});
if (fetched.status !== 0) {
  console.error(fetched.stderr || `Unable to fetch ${baseRef}`);
  process.exit(1);
}

const show = run("git", ["show", `${baseRef}:specs/openapi/openapi.yaml`], {
  cwd: root,
});
if (show.status !== 0) {
  console.error(show.stderr || `Unable to read OpenAPI from ${baseRef}`);
  process.exit(1);
}

const baseSpec = path.join(os.tmpdir(), "openapi-base.yaml");
fs.writeFileSync(baseSpec, show.stdout);
const oasdiff = ensureOasdiff();
const diff = run(oasdiff, ["breaking", baseSpec, currentSpec, "-f", "text"], {
  cwd: root,
});
process.stdout.write(diff.stdout || "");
process.stderr.write(diff.stderr || "");
if (diff.status !== 0) process.exit(diff.status ?? 1);
console.log(`oasdiff: no breaking OpenAPI changes against ${baseRef}`);
