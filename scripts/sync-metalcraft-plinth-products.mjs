#!/usr/bin/env node
/**
 * Project metalcraft-platform seed products → metalcraft-studio plinth-products.json
 * (public-tier Plinth storefront mirror for anonymous catalog search).
 *
 * Source priority:
 * 1. `metalcraft-platform` `apps/storefront/data/public-product-catalog.snapshot.json`
 * 2. `metalcraft-platform` `packages/contracts/src/fixtures/seed-snapshot.json` (legacy)
 * 3. Portal vendor mirror `content/vendor/metalcraft-public-product-catalog.snapshot.json`
 *
 * `TITLE_EN`, `SUMMARY_EN`, and `PRODUCT_EXTRA` backfill EN copy / fields only for
 * the legacy seed path.
 *
 *   pnpm run sync:metalcraft-plinth-products
 *   CHECK_ONLY=1 pnpm run sync:metalcraft-plinth-products
 */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { STOREFRONT_BASE } from "../config/plinth-storefront.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const portalRoot = path.resolve(__dirname, "..");
const outPath = path.join(
  portalRoot,
  "content/context-packs/metalcraft-studio/plinth-products.json"
);

const VENDOR_CATALOG_PATH = path.join(
  portalRoot,
  "content/vendor/metalcraft-public-product-catalog.snapshot.json"
);

const METALCRAFT_ROOT = path.resolve(
  process.env.METALCRAFT_ROOT ?? path.join(portalRoot, "..", "metalcraft-platform")
);

const CHECK_ONLY = process.env.CHECK_ONLY === "1";

const TITLE_EN = {
  "prod-exp-1": "Introductory Silver Ring Forging Experience",
  "prod-phy-1": "Folded Texture Sterling Silver Ring",
  "prod-mat-1": "925 Sterling Silver Sheet 10×10 cm",
  "prod-mat-2": "925 Sterling Silver Wire 1mm × 1m",
  "prod-tool-1": "Bench Hammer Set (three-piece)",
  "prod-venue-1": "Forge Bench Rental (half day)",
  "prod-phy-2": "Tidal Copper Cuff (unique lot)",
};

const SUMMARY_EN = {
  "prod-exp-1": "Four-hour session to forge your own silver ring, including annealing and polishing.",
  "prod-phy-1": "Hand-folded texture ring; sizes available.",
  "prod-mat-1": "Practice sheet for sawing and forging drills.",
  "prod-mat-2": "Annealed soft wire for weaving and fine work drills.",
  "prod-tool-1": "Flat, round, and cross-peen hammers — studio grade.",
  "prod-venue-1": "Basic tools and safety briefing; bring your own material or buy on site.",
  "prod-phy-2": "Auction highlight with hammered surface; optional patina.",
};

/** Fields present in seed.ts but omitted from seed-snapshot.json. */
const PRODUCT_EXTRA = {
  "prod-exp-1": {
    slug: "ring-forging-intro",
    materials: ["sterling_silver"],
    standards: ["925"],
    stock: undefined,
  },
  "prod-phy-1": {
    slug: "folded-band-ring",
    materials: ["sterling_silver"],
    standards: ["925"],
    stock: 5,
  },
  "prod-mat-1": {
    slug: "sterling-silver-sheet",
    materials: ["sterling_silver"],
    standards: ["925"],
    stock: 20,
  },
  "prod-tool-1": {
    slug: "bench-hammer-set",
    materials: ["steel"],
    standards: [],
    stock: 8,
  },
  "prod-venue-1": {
    slug: "forge-bench-rental",
    materials: [],
    standards: [],
    stock: undefined,
  },
  "prod-phy-2": {
    slug: "tidal-cuff",
    materials: ["copper"],
    standards: [],
    stock: 1,
  },
};

const PUBLIC_CATALOG_REL =
  "apps/storefront/data/public-product-catalog.snapshot.json";
const SEED_SNAPSHOT_REL =
  "packages/contracts/src/fixtures/seed-snapshot.json";

function loadProductSource() {
  const publicPath = path.join(METALCRAFT_ROOT, PUBLIC_CATALOG_REL);
  if (existsSync(publicPath)) {
    const bundle = JSON.parse(readFileSync(publicPath, "utf-8"));
    return { bundle, source: PUBLIC_CATALOG_REL, useSeedExtras: false };
  }
  const seedPath = path.join(METALCRAFT_ROOT, SEED_SNAPSHOT_REL);
  if (existsSync(seedPath)) {
    const bundle = JSON.parse(readFileSync(seedPath, "utf-8"));
    return { bundle, source: SEED_SNAPSHOT_REL, useSeedExtras: true };
  }
  const vendorPath = process.env.PLINTH_CATALOG_SNAPSHOT_PATH
    ? path.resolve(process.env.PLINTH_CATALOG_SNAPSHOT_PATH)
    : VENDOR_CATALOG_PATH;
  if (existsSync(vendorPath)) {
    const bundle = JSON.parse(readFileSync(vendorPath, "utf-8"));
    return {
      bundle,
      source: path.relative(portalRoot, vendorPath),
      useSeedExtras: false,
    };
  }
  throw new Error(
    `No Plinth catalog source found (checked metalcraft-platform public/seed and ${vendorPath})`
  );
}

function availability(product) {
  const stock = product.stock;
  if (typeof stock === "number" && stock <= 0) return "sold_out";
  if (product.auctionEligible && stock === 1) return "limited";
  if (typeof stock === "number" && stock > 0 && stock <= 3) return "limited";
  return "in_stock";
}

function auctionStatus(product) {
  if (product.auctionStatus === "upcoming" || product.auctionStatus === "live") {
    return product.auctionStatus;
  }
  if (!product.auctionEligible) return "none";
  return "live";
}

function buildPlinthProductMirrorRows(bundle, useSeedExtras) {
  const catalogRevision =
    typeof bundle.catalogRevision === "string"
      ? bundle.catalogRevision
      : "2026-12-16";
  const stableUpdatedAt = `${catalogRevision}T12:00:00.000Z`;

  return (bundle.products ?? []).map((raw) => {
    const product = useSeedExtras
      ? { ...(PRODUCT_EXTRA[raw.id] ?? {}), ...raw }
      : { ...raw };
    const enTitle = TITLE_EN[product.id] ?? product.title;
    const enSummary = SUMMARY_EN[product.id] ?? product.summary;
    const pathId = product.id;
    return {
      id: product.id,
      slug: product.slug ?? product.id,
      productType: product.productType,
      titleZh: product.title,
      titleEn: enTitle,
      summaryZh: product.summary,
      summaryEn: enSummary,
      materials: product.materials ?? [],
      standards: product.standards ?? [],
      category: product.productType,
      price: product.price,
      currency: product.currency ?? "TWD",
      availability: availability(product),
      auctionEligible: Boolean(product.auctionEligible),
      auctionStatus: auctionStatus(product),
      storefrontUrlEn: `${STOREFRONT_BASE}/en/works/${pathId}`,
      storefrontUrlZhTw: `${STOREFRONT_BASE}/zh-TW/works/${pathId}`,
      mirroredFrom: "plinth-storefront",
      mirrorSourceUrl: `${STOREFRONT_BASE}/en/works/${pathId}`,
      studioId: product.studioId,
      designerId: product.designerId,
      updatedAt: stableUpdatedAt,
    };
  });
}

function main() {
  const { bundle, source, useSeedExtras } = loadProductSource();
  const products = buildPlinthProductMirrorRows(bundle, useSeedExtras);
  if (products.length === 0) {
    throw new Error(`No products in ${source}`);
  }
  const nextJson = `${JSON.stringify(products, null, 2)}\n`;
  if (CHECK_ONLY) {
    if (!existsSync(outPath)) {
      console.error(`check-metalcraft-plinth-products: missing ${outPath}`);
      process.exit(1);
    }
    const current = readFileSync(outPath, "utf-8");
    if (current !== nextJson) {
      console.error(
        `check-metalcraft-plinth-products: ${outPath} is out of sync with ${source}. Run pnpm run sync:metalcraft-plinth-products`
      );
      process.exit(1);
    }
    console.log(
      `check-metalcraft-plinth-products: OK (${products.length} rows, source ${source})`
    );
    return;
  }
  writeFileSync(outPath, nextJson, "utf-8");
  console.log(
    `sync-metalcraft-plinth-products: ${source} → wrote ${products.length} rows → ${outPath}`
  );
}

main();