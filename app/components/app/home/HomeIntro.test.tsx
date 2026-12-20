import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { HomeIntro } from "./HomeIntro";

vi.mock("react-router", () => ({
  Link: ({ to, children, ...props }: { to: string; children: ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("~/shared/i18n/context", () => ({
  useI18n: () => ({
    locale: "zh-TW",
    t: (key: string) => {
      const labels = new Map<string, string>([
        ["home.section.what.title", "What this is"],
        ["home.section.what.desc", "Ask in plain language."],
        ["home.section.how.title", "What you get when you ask"],
        ["home.section.how.desc", "Answer, sources, next step."],
        ["home.step.conclusion", "A clear answer"],
        ["home.step.conclusion.desc", "Understand first."],
        ["home.step.sources", "Sources you can check"],
        ["home.step.sources.desc", "See where it came from."],
        ["home.step.next", "A next step"],
        ["home.step.next.desc", "Know what to do."],
        ["home.section.browse.title", "Browse without asking"],
        ["home.section.browse.desc", "Open the catalog."],
        ["home.section.browse.catalog", "Catalog search"],
        ["home.section.browse.assets", "Data assets"],
        ["home.section.browse.dishes", "Demo catalog: dishes"],
        ["home.section.browse.vueLab", "Vue recipe lab (LIVE)"],
        ["home.cta.dashboard", "Open overview"],
        ["footer.synthetic.hint", "Synthetic catalog."],
      ]);
      return labels.get(key) ?? key;
    },
  }),
}));

describe("HomeIntro", () => {
  it("renders three visitor sections with browse paths", () => {
    render(<HomeIntro />);
    expect(
      screen.getByRole("heading", { name: "What this is" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "What you get when you ask" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Browse without asking" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Catalog search" })
    ).toHaveAttribute("href", "/catalog-search");
    expect(screen.getByRole("link", { name: "Data assets" })).toHaveAttribute(
      "href",
      "/metadata"
    );
    expect(
      screen.getByRole("link", { name: "Demo catalog: dishes" })
    ).toHaveAttribute("href", "/dishes");
    expect(
      screen.getByRole("link", { name: "Vue recipe lab (LIVE)" })
    ).toHaveAttribute(
      "href",
      "https://tessou56.github.io/vue-motion-sandbox/recipes"
    );
    expect(screen.getByRole("link", { name: "Open overview" })).toHaveAttribute(
      "href",
      "/?view=dashboard"
    );
  });
});
