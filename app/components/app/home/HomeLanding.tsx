import { motion } from "motion/react";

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
import { usePrefersReducedMotion } from "~/shared/utils/prefers-reduced-motion";

type HomeLandingProps = {
  className?: string;
  onAsk: (query: string) => void;
  pendingCount?: number;
  pendingKind?: HomePendingKind;
  suggestedAssets?: HomeWorkbenchAsset[];
};

/**
 * First-viewport shell: on a narrow screen the daily-orders plate comes first
 * so source and access are visible before the ask field. Wide screens keep
 * the ask column on the left. DOM order matches the narrow reading order.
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
  const reduceMotion = usePrefersReducedMotion();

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
        <div className="gap-space-24 flex flex-col lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(18rem,22rem)] lg:items-start">
          <div className="lg:col-start-2 lg:row-start-1">
            <HomeFeaturedDailyOrdersCard />
          </div>
          <div className="lg:col-start-1 lg:row-start-1">
            <h1 className="mb-space-12 max-w-3xl font-display text-type-32 font-medium text-foreground md:text-type-72">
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
            </motion.div>
          </div>
        </div>
        <div className="mt-space-24 max-w-xl space-y-space-16">
          <HomeDailyOrdersTasks />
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
