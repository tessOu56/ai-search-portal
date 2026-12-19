/**
 * Shared sync + validation for metalcraft Plinth product mirror.
 * Used by sync-metalcraft-plinth-products.mjs and Vitest contract tests.
 */

import { existsSync, readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import path from "node:path";

import {
  buildStorefrontWorksUrl,
  DEFAULT_STOREFRONT_LOCALE_EN,
  DEFAULT_STOREFRONT_LOCALE_ZH_TW,
} from "../../config/deployment-urls.mjs";

export const ACCEPTANCE_PRODUCT_ID = "prod-mat-2";

export const PUBLIC_CATALOG_REL =
  "apps/storefront/data/public-product-catalog.snapshot.json";

export const VENDOR_CATALOG_FILENAME =
  "metalcraft-public-product-catalog.snapshot.json";

const TITLE_EN = {
  "prod-exp-1": "Introductory Silver Ring Forging Experience",
  "prod-phy-1": "Folded Texture Sterling Silver Ring",
  "prod-mat-1": "925 Sterling Silver Sheet 10×10 cm",
  "prod-mat-2": "925 Sterling Silver Wire 1mm × 1m",
  "prod-tool-1": "Bench Hammer Set (three-piece)",
  "prod-venue-1": "Forge Bench Rental (half day)",
  "prod-phy-2": "Tidal Copper Cuff (unique lot)",
  "prod-phy-3": "Lava Texture Silver Pendant",
  "prod-phy-4": "Morning Mist Earrings (unique lot)",
  "prod-phy-5": "Pier Forged Brooch",
  "prod-phy-6": "Basalt Texture Copper Paperweight",
  "prod-phy-7": "Sea Salt Sterling Bracelet",
  "prod-phy-18": "Yancheng Pier Hammer-Texture Sterling Ring",
  "prod-mat-3": "Copper Sheet 8×8 cm",
  "prod-tool-2": "Jeweler's Saw Frame and Blades",
};

const SUMMARY_EN = {
  "prod-exp-1":
    "Four-hour session to forge your own silver ring, including annealing and polishing.",
  "prod-phy-1": "Hand-folded texture ring; sizes available.",
  "prod-mat-1": "Practice sheet for sawing and forging drills.",
  "prod-mat-2": "Annealed soft wire for weaving and fine work drills.",
  "prod-tool-1": "Flat, round, and cross-peen hammers — studio grade.",
  "prod-venue-1":
    "Basic tools and safety briefing; bring your own material or buy on site.",
  "prod-phy-2": "Auction highlight with hammered surface; optional patina.",
  "prod-phy-18":
    "Sterling ring inspired by Yancheng Pier with hammered facets and matte finish.",
};

export function resolvePublicCatalogSource({
  portalRoot,
  metalcraftRoot,
  vendorCatalogPath,
}) {
  const publicPath = path.join(metalcraftRoot, PUBLIC_CATALOG_REL);
  if (existsSync(publicPath)) {
    return { absolutePath: publicPath, sourcePath: PUBLIC_CATALOG_REL };
  }
  const vendorPath =
    vendorCatalogPath ??
    path.join(portalRoot, "content/vendor", VENDOR_CATALOG_FILENAME);
  if (!existsSync(vendorPath)) {
    throw new Error(
      `Plinth sync failed: no public catalog snapshot at ${publicPath} or ${vendorPath}`
    );
  }
  return {
    absolutePath: vendorPath,
    sourcePath: path.relative(portalRoot, vendorPath),
  };
}

export function readMetalcraftCommitSha(metalcraftRoot) {
  if (!existsSync(path.join(metalcraftRoot, ".git"))) return null;
  try {
    const sha = execSync("git rev-parse HEAD", {
      cwd: metalcraftRoot,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    return sha || null;
  } catch {
    return null;
  }
}

export function snapshotGeneratedAtFromBundle(bundle) {
  if (typeof bundle.generatedAt === "string") {
    return bundle.generatedAt;
  }
  const revision =
    typeof bundle.catalogRevision === "string"
      ? bundle.catalogRevision
      : "1970-01-01";
  return `${revision}T12:00:00.000Z`;
}

function availability(product) {
  const stock = product.stock;
  if (typeof stock === "number" && stock <= 0) return "sold_out";
  if (product.auctionEligible && stock === 1) return "limited";
  if (typeof stock === "number" && stock > 0 && stock <= 3) return "limited";
  return "in_stock";
}

function auctionStatus(product) {
  if (
    product.auctionStatus === "upcoming" ||
    product.auctionStatus === "live"
  ) {
    return product.auctionStatus;
  }
  if (!product.auctionEligible) return "none";
  return "live";
}

export function buildMirrorProducts(bundle) {
  const catalogRevision =
    typeof bundle.catalogRevision === "string"
      ? bundle.catalogRevision
      : "2026-12-16";
  const stableUpdatedAt = `${catalogRevision}T12:00:00.000Z`;

  const products = bundle.products ?? [];
  if (!Array.isArray(products) || products.length === 0) {
    throw new Error("Plinth sync failed: public catalog snapshot has no products");
  }

  return products.map((raw) => {
    const product = { ...raw };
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
      storefrontUrlEn: buildStorefrontWorksUrl(
        DEFAULT_STOREFRONT_LOCALE_EN,
        pathId
      ),
      storefrontUrlZhTw: buildStorefrontWorksUrl(
        DEFAULT_STOREFRONT_LOCALE_ZH_TW,
        pathId
      ),
      mirroredFrom: "plinth-storefront",
      mirrorSourceUrl: buildStorefrontWorksUrl(
        DEFAULT_STOREFRONT_LOCALE_EN,
        pathId
      ),
      studioId: product.studioId,
      designerId: product.designerId,
      updatedAt: stableUpdatedAt,
    };
  });
}

export function buildPackFile({
  sourcePath,
  metalcraftCommitSha,
  snapshotGeneratedAt,
  indexedAt,
  products,
}) {
  return {
    provenance: {
      sourcePath,
      metalcraftCommitSha,
      snapshotGeneratedAt,
      indexedAt,
    },
    products,
  };
}

export function assertMirrorPackFile(packFile) {
  if (!packFile || typeof packFile !== "object") {
    throw new Error("Plinth mirror check failed: invalid pack file");
  }
  const products = packFile.products;
  if (!Array.isArray(products) || products.length === 0) {
    throw new Error("Plinth mirror check failed: products list is missing or empty");
  }
  if (!products.some((p) => p?.id === ACCEPTANCE_PRODUCT_ID)) {
    throw new Error(
      `Plinth mirror check failed: missing acceptance product ${ACCEPTANCE_PRODUCT_ID}`
    );
  }
  const prov = packFile.provenance;
  if (!prov || typeof prov.sourcePath !== "string" || !prov.sourcePath) {
    throw new Error("Plinth mirror check failed: provenance.sourcePath is required");
  }
  if (!prov.snapshotGeneratedAt || !prov.indexedAt) {
    throw new Error(
      "Plinth mirror check failed: provenance.snapshotGeneratedAt and indexedAt are required"
    );
  }
}

export function loadBundleFromPath(absolutePath) {
  return JSON.parse(readFileSync(absolutePath, "utf-8"));
}