import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  ACCEPTANCE_PRODUCT_ID,
  assertMirrorPackFile,
  buildMirrorProducts,
  buildPackFile,
  loadBundleFromPath,
  resolvePublicCatalogSource,
} from "./lib/plinth-products-sync-core.mjs";

const portalRoot = join(import.meta.dirname, "..");
const vendorSnapshot = join(
  portalRoot,
  "content/vendor/metalcraft-public-product-catalog.snapshot.json"
);
const FIXTURE_ISO = "2026-12-16T12:00:00.000Z";
const MIRROR_FILE_NAME = "plinth-products.json";

function runCheck(outPath: string): { status: number | null; output: string } {
  const result = spawnSync(
    "node",
    ["scripts/sync-metalcraft-plinth-products.mjs"],
    {
      cwd: portalRoot,
      env: {
        ...process.env,
        CHECK_ONLY: "1",
        PLINTH_CATALOG_SNAPSHOT_PATH: vendorSnapshot,
        PLINTH_MIRROR_OUT_PATH: outPath,
      },
      encoding: "utf-8",
    }
  );
  return {
    status: result.status,
    output: String(result.stdout) + String(result.stderr),
  };
}

describe("plinth-products sync core", () => {
  it("resolvePublicCatalogSource uses vendored snapshot when platform checkout is absent", () => {
    const metalcraftRoot = join(tmpdir(), "no-metalcraft-repo");
    const resolved = resolvePublicCatalogSource({
      portalRoot,
      metalcraftRoot,
      vendorCatalogPath: vendorSnapshot,
    });
    expect(resolved.absolutePath).toBe(vendorSnapshot);
    expect(resolved.sourcePath).toContain("content/vendor");
  });

  it("buildMirrorProducts includes acceptance product prod-mat-2", () => {
    const bundle = loadBundleFromPath(vendorSnapshot);
    const products = buildMirrorProducts(bundle);
    expect(products.some((p) => p.id === ACCEPTANCE_PRODUCT_ID)).toBe(true);
    const mat2 = products.find((p) => p.id === ACCEPTANCE_PRODUCT_ID);
    expect(mat2?.storefrontUrlEn).toContain("/works/prod-mat-2");
  });

  it("assertMirrorPackFile rejects empty products", () => {
    expect(() =>
      assertMirrorPackFile(
        buildPackFile({
          sourcePath: "content/vendor/x.json",
          metalcraftCommitSha: null,
          snapshotGeneratedAt: FIXTURE_ISO,
          indexedAt: FIXTURE_ISO,
          products: [],
        })
      )
    ).toThrow(/empty/i);
  });

  it("assertMirrorPackFile rejects missing acceptance id", () => {
    expect(() =>
      assertMirrorPackFile({
        provenance: {
          sourcePath: "content/vendor/x.json",
          metalcraftCommitSha: null,
          snapshotGeneratedAt: FIXTURE_ISO,
          indexedAt: FIXTURE_ISO,
        },
        products: [
          {
            id: "prod-only",
            slug: "prod-only",
            productType: "material",
            titleZh: "測試",
            titleEn: "Test",
            summaryZh: "摘要",
            summaryEn: "Summary",
            materials: [],
            standards: [],
            category: "material",
            price: 1,
            currency: "TWD",
            availability: "in_stock",
            auctionEligible: false,
            auctionStatus: "none",
            storefrontUrlEn: "https://example.com/en/works/prod-only",
            storefrontUrlZhTw: "https://example.com/zh-TW/works/prod-only",
            mirroredFrom: "plinth-storefront",
            mirrorSourceUrl: "https://example.com/en/works/prod-only",
            studioId: "studio-1",
            designerId: "designer-1",
            updatedAt: FIXTURE_ISO,
          },
        ],
      })
    ).toThrow(ACCEPTANCE_PRODUCT_ID);
  });
});

describe("check-metalcraft-plinth-products", () => {
  it("fails when mirror file is missing", () => {
    const dir = mkdtempSync(join(tmpdir(), "plinth-check-missing-"));
    const missingOut = join(dir, MIRROR_FILE_NAME);
    const { status, output } = runCheck(missingOut);
    expect(status).not.toBe(0);
    expect(output).toMatch(/missing/i);
    rmSync(dir, { recursive: true, force: true });
  });

  it("fails when mirror file has empty products", () => {
    const dir = mkdtempSync(join(tmpdir(), "plinth-check-empty-"));
    const out = join(dir, MIRROR_FILE_NAME);
    const emptyMirror = `${JSON.stringify(
      {
        provenance: {
          sourcePath: "content/vendor/x.json",
          metalcraftCommitSha: null,
          snapshotGeneratedAt: FIXTURE_ISO,
          indexedAt: FIXTURE_ISO,
        },
        products: [],
      },
      null,
      2
    )}\n`;
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- vitest temp dir from mkdtemp
    writeFileSync(out, emptyMirror, "utf-8");
    const { status, output } = runCheck(out);
    expect(status).not.toBe(0);
    expect(output).toMatch(/empty/i);
    rmSync(dir, { recursive: true, force: true });
  });
});
