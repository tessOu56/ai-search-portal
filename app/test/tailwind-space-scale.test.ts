import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import tailwindConfig from "../../tailwind.config";

const ALLOWED = new Set(
  Object.keys(tailwindConfig.theme?.extend?.spacing ?? {}).filter((key) =>
    key.startsWith("space-")
  )
);

const TOKEN = /-space-(\d+)\b/g;

function walk(dir: string, files: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      walk(path, files);
      continue;
    }
    if (
      /\.(tsx|ts|css)$/.test(entry) &&
      !entry.endsWith(".test.ts") &&
      !entry.endsWith(".test.tsx")
    ) {
      files.push(path);
    }
  }
  return files;
}

describe("tailwind space scale", () => {
  it("only uses configured space-* tokens in app source", () => {
    expect([...ALLOWED].sort()).toEqual([
      "space-16",
      "space-2",
      "space-32",
      "space-4",
      "space-8",
    ]);

    const unknown: string[] = [];
    for (const file of walk(join(process.cwd(), "app"))) {
      const source = readFileSync(file, "utf8");
      for (const match of source.matchAll(TOKEN)) {
        const token = `space-${match[1]}`;
        if (!ALLOWED.has(token)) unknown.push(`${file}: ${token}`);
      }
    }
    expect(unknown).toEqual([]);
  });
});
