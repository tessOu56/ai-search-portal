import { motion, useReducedMotion } from "motion/react";

import { HomeAskPanel } from "~/components/app/home/HomeAskPanel";
import {
  type HomePendingKind,
  HomeWorkbench,
  type HomeWorkbenchAsset,
} from "~/components/app/home/HomeWorkbench";
import { BrandMark } from "~/components/ui/BrandMark";
import { useI18n } from "~/shared/i18n/context";
import { cn } from "~/shared/utils/cn";

type HomeLandingProps = {
  className?: string;
  onAsk: (query: string) => void;
  pendingCount?: number;
  pendingKind?: HomePendingKind;
  suggestedAssets?: HomeWorkbenchAsset[];
};

/**
 * First-viewport shell: brand + outcome headline + ask panel.
 * Atmosphere glow is lifted to the page wrapper (spans into second screen).
 * Surface: marketing.
 */
export function HomeLanding({
  className,
  onAsk,
  pendingCount = 0,
  pendingKind = "none",
  suggestedAssets = [],
}: HomeLandingProps) {
  const { t } = useI18n();
  const reduceMotion = useReducedMotion();

  return (
    <section
      className={cn(
        "relative isolate flex min-h-[calc(100dvh-var(--chrome-topbar,4rem))] flex-1 flex-col justify-center overflow-hidden",
        className
      )}
      id="home-chat"
      aria-label={t("app.title")}
    >
      <div className="mx-auto w-full max-w-5xl px-space-16 py-space-32 md:p-space-32">
        <div className="mb-space-16">
          <BrandMark
            size="xl"
            mode="tilt"
            interactive
            lockup="stacked"
            wordmark={t("app.title")}
            className="text-foreground"
          />
        </div>
        <h1 className="mb-space-16 max-w-3xl font-display text-type-52 font-medium text-foreground md:text-type-72">
          {t("home.title")}
        </h1>
        <motion.p
          className="mb-space-32 max-w-xl text-type-16 text-muted-foreground md:text-type-20"
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.22 }}
        >
          {t("home.tagline")}
        </motion.p>
        <motion.div
          className="flex flex-col items-start gap-space-16"
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.3 }}
        >
          <HomeAskPanel onSubmit={onAsk} />
          <HomeWorkbench
            pendingCount={pendingCount}
            pendingKind={pendingKind}
            suggestedAssets={suggestedAssets}
          />
        </motion.div>
      </div>
    </section>
  );
}
