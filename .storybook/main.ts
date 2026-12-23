import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: ["../app/features/catalogsearch/*.stories.tsx"],
  addons: ["@storybook/addon-vitest"],
  framework: {
    name: "@storybook/react-vite",
    options: {},
  },
  async viteFinal(config) {
    const flat = (config.plugins ?? []).flat(Infinity);
    config.plugins = flat.filter((plugin) => {
      const name =
        plugin && typeof plugin === "object" && "name" in plugin
          ? String(plugin.name)
          : "";
      return (
        !name.includes("react-router") &&
        !name.includes("cloudflare") &&
        !name.includes("sentry")
      );
    });
    config.resolve ??= {};
    config.resolve.dedupe = [
      ...new Set([...(config.resolve.dedupe ?? []), "react", "react-dom"]),
    ];
    return config;
  },
};

export default config;
