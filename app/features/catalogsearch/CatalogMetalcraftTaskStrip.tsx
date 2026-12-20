import { Link } from "react-router";

import { Button } from "~/components/ui/Button";
import { useI18n } from "~/shared/i18n/context";
import { buildCatalogSearchUrl } from "~/shared/navigation";
import { dailyOrdersSearchQuery } from "~/shared/utils/daily-orders-query";

import { CATALOG_JOURNEY_TASK, METALCRAFT_PACK_ID } from "./catalog-journey";
import type { CatalogSearchViewModel } from "./catalog-search.types";

function taskHref(
  taskId: string,
  model: CatalogSearchViewModel,
  dailyOrdersQuery: string
): string {
  if (taskId === CATALOG_JOURNEY_TASK.dailyOrders) {
    return buildCatalogSearchUrl({
      q: dailyOrdersQuery,
      pack: METALCRAFT_PACK_ID,
      task: CATALOG_JOURNEY_TASK.dailyOrders,
    });
  }
  if (taskId === CATALOG_JOURNEY_TASK.ordersIntegrate) {
    return buildCatalogSearchUrl({
      q: model.query || "orders",
      type: model.activeType ?? "API",
      pack: METALCRAFT_PACK_ID,
      task: CATALOG_JOURNEY_TASK.ordersIntegrate,
      audience:
        model.portalAudience === "internal-ops"
          ? undefined
          : model.portalAudience,
    });
  }
  return `/metadata/tbl-orders?pack=${METALCRAFT_PACK_ID}&purpose=operations&role=analyst&task=${CATALOG_JOURNEY_TASK.orderDetail}`;
}

const TASKS = [
  {
    id: CATALOG_JOURNEY_TASK.dailyOrders,
    testId: "catalog-task-daily-order-counts",
    titleKey: "home.task.dailyCounts.title",
  },
  {
    id: CATALOG_JOURNEY_TASK.ordersIntegrate,
    testId: "catalog-task-integrate-orders",
    titleKey: "home.task.integrate.title",
  },
  {
    id: CATALOG_JOURNEY_TASK.orderDetail,
    testId: "catalog-task-request-detail",
    titleKey: "home.task.requestDetail.title",
  },
] as const;

export function CatalogMetalcraftTaskStrip({
  model,
}: {
  model: CatalogSearchViewModel;
}) {
  const { t, locale } = useI18n();
  const dailyOrdersQuery = dailyOrdersSearchQuery(locale);
  const active = model.journeyTask ?? "";
  return (
    <nav
      className="flex flex-wrap gap-space-8"
      aria-label={t("catalog.journey.taskStripAria")}
      data-testid="catalog-metalcraft-task-strip"
    >
      {TASKS.map((task) => {
        const isActive = task.id === active;
        return (
          <Button
            key={task.id}
            asChild
            size="sm"
            variant={isActive ? "default" : "outline"}
            className="min-h-9"
          >
            <Link
              to={taskHref(task.id, model, dailyOrdersQuery)}
              data-testid={task.testId}
              aria-current={isActive ? "page" : undefined}
            >
              {t(task.titleKey)}
            </Link>
          </Button>
        );
      })}
    </nav>
  );
}
