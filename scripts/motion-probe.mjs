#!/usr/bin/env node
/**
 * Dev-only: Better Design motion probe (Moddingflow/better-design v1.8.0).
 * Requires local dev server (default http://127.0.0.1:5173) and Chrome/Chromium.
 */
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const probeScript = path.join(
  root,
  "node_modules",
  "@moddingflow",
  "better-design",
  "skills",
  "better-design",
  "scripts",
  "motion_probe.mjs"
);

const base = (process.env.MOTION_PROBE_URL ?? "http://localhost:5173").replace(
  /\/$/,
  ""
);
const width = process.env.MOTION_PROBE_WIDTH ?? "390";
const height = process.env.MOTION_PROBE_HEIGHT ?? "844";

const CLEAR_QUERY = "motion-probe-empty-zzzzz";

const targets = [
  {
    name: "search",
    url: `${base}/catalog-search`,
    selector: '[data-testid="catalog-search-submit"]',
  },
  {
    name: "clear",
    url: `${base}/catalog-search?material=sterling_silver&q=${encodeURIComponent(CLEAR_QUERY)}`,
    selector: '[data-testid="catalog-search-clear"]',
  },
];

function chromePath() {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  try {
    const { chromium } = require("@playwright/test");
    const p = chromium.executablePath();
    if (p && existsSync(p)) return p;
  } catch {
    /* Playwright not installed */
  }
  return undefined;
}

if (!existsSync(probeScript)) {
  console.error(
    "motion_probe.mjs not found. Run pnpm install (devDependency @moddingflow/better-design#v1.8.0)."
  );
  process.exit(2);
}

const chrome = chromePath();
const chromeArgs = chrome ? ["--chrome", chrome] : [];

let failed = false;

for (const reduced of [false, true]) {
  const label = reduced ? "prefers-reduced-motion" : "default motion";
  console.log(`\n=== motion probe (${label}) ===\n`);
  for (const target of targets) {
    console.log(`--- ${target.name} @ ${target.url} ---`);
    const args = [
      probeScript,
      target.url,
      "--width",
      width,
      "--height",
      height,
      "--selector",
      target.selector,
      ...chromeArgs,
    ];
    if (reduced) args.push("--reduced-motion");

    const result = spawnSync(process.execPath, args, {
      stdio: "inherit",
      env: process.env,
    });
    if (result.status !== 0) failed = true;
  }
}

process.exit(failed ? 1 : 0);