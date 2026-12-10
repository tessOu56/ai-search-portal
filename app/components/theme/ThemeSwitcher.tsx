import { useEffect, useState } from "react";

import { Select } from "~/components/ui/Select";
import { Switch } from "~/components/ui/Switch";
import { useI18n } from "~/shared/i18n/context";

/**
 * 主題切換器 — 語意 token 由 explore-design-sdk 供應（app/styles/tokens.portal.css）。
 * 切換僅改 <html> 的 data-theme 與 .dark，元件與畫面不需知道任何色值。
 * 持久化：localStorage（portal-theme / portal-mode），init script 在 root.tsx 防 FOUC。
 */
const THEMES = [
  { id: "wakakusa", labelKey: "theme.name.wakakusa" },
  { id: "mitsurou", labelKey: "theme.name.mitsurou" },
  { id: "yamabuki", labelKey: "theme.name.yamabuki" },
  { id: "matcha-fuji", labelKey: "theme.name.matcha-fuji" },
] as const;

/** 預設主題（PALETTE v5：若草指派 portal 為預設；蜜蝋為 [data-app] 基底、經 data-theme 移除切回） */
const DEFAULT_THEME = "wakakusa";

type ThemeId = (typeof THEMES)[number]["id"];

type ThemeSwitcherProps = {
  themeLabel: string;
  toLightLabel: string;
  toDarkLabel: string;
};

export function ThemeSwitcher({
  themeLabel,
  toLightLabel,
  toDarkLabel,
}: ThemeSwitcherProps) {
  const { t } = useI18n();
  const [theme, setTheme] = useState<ThemeId>(DEFAULT_THEME);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("portal-theme");
    if (savedTheme && THEMES.some((item) => item.id === savedTheme)) {
      setTheme(savedTheme as ThemeId);
    }
    setDark(window.localStorage.getItem("portal-mode") === "dark");
  }, []);

  function applyTheme(next: ThemeId) {
    setTheme(next);
    window.localStorage.setItem("portal-theme", next);
    if (next === "mitsurou") {
      delete document.documentElement.dataset.theme;
    } else {
      document.documentElement.dataset.theme = next;
    }
  }

  function applyMode(nextDark: boolean) {
    setDark(nextDark);
    window.localStorage.setItem("portal-mode", nextDark ? "dark" : "light");
    document.documentElement.classList.toggle("dark", nextDark);
  }

  return (
    <div className="flex items-center gap-space-8">
      <Select
        value={theme}
        options={THEMES.map((item) => ({
          value: item.id,
          label: t(item.labelKey),
        }))}
        onValueChange={(next) => {
          const found = THEMES.find((item) => item.id === next);
          if (found) applyTheme(found.id);
        }}
        aria-label={`${themeLabel}: ${t(
          THEMES.find((item) => item.id === theme)?.labelKey ??
            "theme.name.wakakusa"
        )}`}
      />
      <span className="text-type-12 text-muted-foreground">
        {dark ? t("theme.mode.dark") : t("theme.mode.light")}
      </span>
      <Switch
        checked={dark}
        onCheckedChange={applyMode}
        aria-label={dark ? toLightLabel : toDarkLabel}
      />
    </div>
  );
}
