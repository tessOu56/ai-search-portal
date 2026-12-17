#!/usr/bin/env node
/**
 * Project metalcraft-platform public catalog → metalcraft-studio plinth-products.json.
 * Only accepts the public-product-catalog snapshot (platform checkout or vendored copy).
 *
 *   pnpm run sync:metalcraft-plinth-products
 *   CHECK_ONLY=1 pnpm run sync:metalcraft-plinth-products
 */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  assertMirrorPackFile,
  buildMirrorProducts,
  buildPackFile,
  loadBundleFromPath,
  readMetalcraftCommitSha,
  resolvePublicCatalogSource,
  snapshotGeneratedAtFromBundle,
} from "./lib/plinth-products-sync-core.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const portalRoot = path.resolve(__dirname, "..");
const outPath =
  process.env.PLINTH_MIRROR_OUT_PATH ??
  path.join(
    portalRoot,
    "content/context-packs/metalcraft-studio/plinth-products.json"
  );

const METALCRAFT_ROOT = path.resolve(
  process.env.METALCRAFT_ROOT ?? path.join(portalRoot, "..", "metalcraft-platform")
);

const CHECK_ONLY = process.env.CHECK_ONLY === "1";

const vendorOverride = process.env.PLINTH_CATALOG_SNAPSHOT_PATH
  ? path.resolve(process.env.PLINTH_CATALOG_SNAPSHOT_PATH)
  : undefined;

function buildExpectedPackFile() {
  const { absolutePath, sourcePath } = resolvePublicCatalogSource({
    portalRoot,
    metalcraftRoot: METALCRAFT_ROOT,
    vendorCatalogPath: vendorOverride,
  });
  const bundle = loadBundleFromPath(absolutePath);
  const products = buildMirrorProducts(bundle);
  const fromPlatform = sourcePath === "apps/storefront/data/public-product-catalog.snapshot.json";
  const metalcraftCommitSha = fromPlatform
    ? readMetalcraftCommitSha(METALCRAFT_ROOT)
    : null;
  const snapshotGeneratedAt = snapshotGeneratedAtFromBundle(bundle);
  let indexedAt = new Date().toISOString();
  if (existsSync(outPath)) {
    try {
      const current = JSON.parse(readFileSync(outPath, "utf-8"));
      const sameProducts =
        JSON.stringify(current.products) === JSON.stringify(products);
      const sameSnapshot =
        current.provenance?.snapshotGeneratedAt === snapshotGeneratedAt &&
        current.provenance?.sourcePath === sourcePath;
      if (sameProducts && sameSnapshot && current.provenance?.indexedAt) {
        indexedAt = current.provenance.indexedAt;
      }
    } catch {
      /* fresh write */
    }
  }
  return buildPackFile({
    sourcePath,
    metalcraftCommitSha,
    snapshotGeneratedAt,
    indexedAt,
    products,
  });
}

function main() {
  const expected = buildExpectedPackFile();
  assertMirrorPackFile(expected);

  if (CHECK_ONLY) {
    if (!existsSync(outPath)) {
      console.error(`check-metalcraft-plinth-products: missing ${outPath}`);
      process.exit(1);
    }
    let current;
    try {
      current = JSON.parse(readFileSync(outPath, "utf-8"));
    } catch {
      console.error(`check-metalcraft-plinth-products: unreadable ${outPath}`);
      process.exit(1);
    }
    try {
      assertMirrorPackFile(current);
    } catch (err) {
      console.error(
        err instanceof Error ? err.message : "Plinth mirror check failed"
      );
      process.exit(1);
    }

    const expectedProducts = JSON.stringify(expected.products);
    const currentProducts = JSON.stringify(current.products);
    if (expectedProducts !== currentProducts) {
      console.error(
        `check-metalcraft-plinth-products: products out of sync with ${expected.provenance.sourcePath}. Run pnpm run sync:metalcraft-plinth-products`
      );
      process.exit(1);
    }
    if (
      current.provenance?.sourcePath !== expected.provenance.sourcePath ||
      current.provenance?.snapshotGeneratedAt !==
        expected.provenance.snapshotGeneratedAt
    ) {
      console.error(
        `check-metalcraft-plinth-products: provenance out of sync. Run pnpm run sync:metalcraft-plinth-products`
      );
      process.exit(1);
    }
    console.log(
      `check-metalcraft-plinth-products: OK (${current.products.length} rows, source ${current.provenance.sourcePath})`
    );
    return;
  }

  const nextJson = `${JSON.stringify(expected, null, 2)}\n`;
  writeFileSync(outPath, nextJson, "utf-8");
  console.log(
    `sync-metalcraft-plinth-products: ${expected.provenance.sourcePath} → wrote ${expected.products.length} rows → ${outPath}`
  );
}

main();