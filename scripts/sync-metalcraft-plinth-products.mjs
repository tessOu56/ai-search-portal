#!/usr/bin/env node
/**
 * Project metalcraft-platform seed products → metalcraft-studio plinth-products.json
 * (public-tier Plinth storefront mirror for anonymous catalog search).
 *
 * Source of truth: `metalcraft-platform` `seed-snapshot.json` `products[]` — every
 * row is mirrored (no allowlist). `TITLE_EN`, `SUMMARY_EN`, and `PRODUCT_EXTRA`
 * only backfill fields missing from older snapshots; new IDs from storefront seed
 * (e.g. prod-phy-3 … prod-tool-2) sync automatically with zh title/summary + `/works/<id>` URLs.
 *
 *   METALCRAFT_ROOT=../metalcraft-platform pnpm run sync:metalcraft-plinth-products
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

const METALCRAFT_ROOT = path.resolve(
  process.env.METALCRAFT_ROOT ?? path.join(portalRoot, "..", "metalcraft-platform")
);

const TITLE_EN = {
  "prod-exp-1": "Introductory Silver Ring Forging Experience",
  "prod-phy-1": "Folded Texture Sterling Silver Ring",
  "prod-mat-1": "925 Sterling Silver Sheet 10×10 cm",
  "prod-tool-1": "Bench Hammer Set (three-piece)",
  "prod-venue-1": "Forge Bench Rental (half day)",
  "prod-phy-2": "Tidal Copper Cuff (unique lot)",
};

const SUMMARY_EN = {
  "prod-exp-1": "Four-hour session to forge your own silver ring, including annealing and polishing.",
  "prod-phy-1": "Hand-folded texture ring; sizes available.",
  "prod-mat-1": "Practice sheet for sawing and forging drills.",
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

function loadSeed() {
  const jsonPath = path.join(
    METALCRAFT_ROOT,
    "packages/contracts/src/fixtures/seed-snapshot.json"
  );
  if (!existsSync(jsonPath)) {
    throw new Error(`Seed not found: ${jsonPath}`);
  }
  return JSON.parse(readFileSync(jsonPath, "utf-8"));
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

function mirrorRow(product) {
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
    updatedAt: new Date().toISOString(),
  };
}

function main() {
  const seed = loadSeed();
  const products = (seed.products ?? []).map((raw) =>
    mirrorRow({ ...(PRODUCT_EXTRA[raw.id] ?? {}), ...raw })
  );
  if (products.length === 0) {
    throw new Error("No products in seed bundle");
  }
  writeFileSync(outPath, `${JSON.stringify(products, null, 2)}\n`, "utf-8");
  console.log(
    `sync-metalcraft-plinth-products: wrote ${products.length} rows → ${outPath}`
  );
}

main();