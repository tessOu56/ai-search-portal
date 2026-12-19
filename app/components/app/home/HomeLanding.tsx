import { motion, useReducedMotion } from "motion/react";

import { HomeAskPanel } from "~/components/app/home/HomeAskPanel";
import { HomeDailyOrdersTasks } from "~/components/app/home/HomeDailyOrdersTasks";
import { HomeFeaturedDailyOrdersCard } from "~/components/app/home/HomeFeaturedDailyOrdersCard";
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
 * First-viewport shell: ask on the left, a clickable daily-orders plate on the right.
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
      <div className="py-space-24 mx-auto w-full max-w-6xl px-space-16 md:px-space-32">
        <div className="mb-space-12">
          <BrandMark
            size="xl"
            mode="tilt"
            interactive
            lockup="stacked"
            wordmark={t("app.title")}
            className="text-foreground"
          />
        </div>
        <div className="gap-space-24 grid items-start lg:grid-cols-[minmax(0,1.15fr)_minmax(18rem,22rem)]">
          <div>
            <h1 className="mb-space-12 max-w-3xl font-display text-type-52 font-medium text-foreground md:text-type-72">
              {t("home.title")}
            </h1>
            <motion.p
              className="mb-space-24 max-w-xl text-type-16 text-muted-foreground md:text-type-20"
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
              <HomeDailyOrdersTasks />
            </motion.div>
          </div>
          <HomeFeaturedDailyOrdersCard />
        </div>
        <div className="mt-space-24 max-w-xl">
          <HomeWorkbench
            pendingCount={pendingCount}
            pendingKind={pendingKind}
            suggestedAssets={suggestedAssets}
          />
        </div>
      </div>
    </section>
  );
}
