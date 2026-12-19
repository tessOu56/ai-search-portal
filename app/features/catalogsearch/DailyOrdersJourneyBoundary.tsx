import { Callout } from "~/components/ui/Callout";
import { useI18n } from "~/shared/i18n/context";

/**
 * First-screen boundary for the daily-orders guided path (metalcraft-studio).
 */
export function DailyOrdersJourneyBoundary({ task }: { task?: string }) {
  const { t } = useI18n();
  if (task !== "daily-orders") return null;
  return (
    <Callout
      tone="info"
      role="status"
      data-testid="daily-orders-journey-boundary"
    >
      <p className="font-medium text-foreground">
        {t("catalog.dailyOrders.boundary")}
      </p>
    </Callout>
  );
}
