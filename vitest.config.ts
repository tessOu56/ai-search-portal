import path from "node:path";
import { fileURLToPath } from "node:url";

import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

const dirname = path.dirname(fileURLToPath(import.meta.url));

type UnitReporter =
  | "default"
  | ["json", { outputFile: string }]
  | ["junit", { outputFile: string }];

const ciUnitReporters: UnitReporter[] =
  process.env.CI === "true"
    ? [
        "default",
        ["json", { outputFile: "reports/vitest-results.json" }],
        ["junit", { outputFile: "reports/junit.xml" }],
      ]
    : ["default"];

export default defineConfig({
  test: {
    // Vitest 4 omits `reporters` from ProjectConfig. Keep them on the root so
    // `vitest run --project unit` still writes reports/junit.xml in CI.
    reporters: [...ciUnitReporters],
    outputFile: {
      json: "reports/vitest-results.json",
      junit: "reports/junit.xml",
    },
    projects: [
      {
        extends: "./vite.config.ts",
        test: {
          name: "unit",
        },
      },
      {
        resolve: {
          tsconfigPaths: true,
          dedupe: ["react", "react-dom"],
          alias: {
            react: path.resolve(dirname, "node_modules/react"),
            "react-dom": path.resolve(dirname, "node_modules/react-dom"),
          },
        },
        plugins: [
          await storybookTest({
            configDir: path.join(dirname, ".storybook"),
          }),
        ],
        test: {
          name: "storybook",
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
});
