#!/usr/bin/env node
/**
 * Wrapper for the cross-layer search timeout harness (writes reports artifact).
 * @see app/middleware/search-timeout-incident.harness.test.ts
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

const result = spawnSync(
  "pnpm",
  [
    "exec",
    "vitest",
    "run",
    "app/middleware/search-timeout-incident.harness.test.ts",
  ],
  {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, VITEST_INCLUDE_REPRO: "1" },
  }
);
process.exit(result.status ?? 1);