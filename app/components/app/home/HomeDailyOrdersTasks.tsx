import { Link } from "react-router";

import { Button } from "~/components/ui/Button";
import { useI18n } from "~/shared/i18n/context";
import { buildCatalogSearchUrl } from "~/shared/navigation";
import { dailyOrdersSearchQuery } from "~/shared/utils/daily-orders-query";

const PACK = "metalcraft-studio";

function taskLinks(dailyOrdersQuery: string) {
  return [
    {
      testId: "home-task-daily-order-counts",
      titleKey: "home.task.dailyCounts.title",
      descKey: "home.task.dailyCounts.desc",
      href: buildCatalogSearchUrl({
        q: dailyOrdersQuery,
        pack: PACK,
        task: "daily-orders",
      }),
    },
    {
      testId: "home-task-integrate-orders",
      titleKey: "home.task.integrate.title",
      descKey: "home.task.integrate.desc",
      href: buildCatalogSearchUrl({
        q: "orders",
        type: "API",
        pack: PACK,
        task: "orders-integrate",
        audience: "external-partners",
      }),
    },
    {
      testId: "home-task-request-detail",
      titleKey: "home.task.requestDetail.title",
      descKey: "home.task.requestDetail.desc",
      href: `/metadata/tbl-orders?pack=${PACK}&purpose=operations&role=analyst&task=order-detail`,
    },
  ] as const;
}
/**
 * Task-language entry points for the metalcraft-studio daily-orders journey.
 * Surface: marketing / product.
 */
export function HomeDailyOrdersTasks() {
  const { t, locale } = useI18n();
  return (
    <div className="space-y-space-8" data-testid="home-daily-orders-tasks">
      <p className="text-type-12 font-medium uppercase tracking-wide text-muted-foreground">
        {t("home.task.sectionTitle")}
      </p>
      <ul className="space-y-space-8">
        {taskLinks(dailyOrdersSearchQuery(locale)).map((task) => (
          <li key={task.testId}>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-auto py-space-8"
            >
              <Link to={task.href} data-testid={task.testId}>
                <span className="block text-left">
                  <span className="block text-type-14 font-medium text-foreground">
                    {t(task.titleKey)}
                  </span>
                  <span className="block text-type-12 font-normal text-muted-foreground">
                    {t(task.descKey)}
                  </span>
                </span>
              </Link>
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
