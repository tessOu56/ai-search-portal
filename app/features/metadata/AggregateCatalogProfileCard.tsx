import type {
  AggregateCatalogProfileContract,
  AggregateSyntheticSampleRow,
} from "@ai-search-portal/contracts";

import { Panel } from "~/components/ui/Panel";
import { useI18n } from "~/shared/i18n/context";

export function AggregateCatalogProfileCard({
  profile,
}: {
  profile: AggregateCatalogProfileContract;
}) {
  const { t } = useI18n();

  return (
    <Panel data-testid="aggregate-catalog-profile">
      <p className="text-type-14 text-muted-foreground">
        {t("metadata.aggregate.desc")}
      </p>
      <dl className="mt-space-16 grid gap-space-16 text-type-14 sm:grid-cols-2">
        <div>
          <dt className="text-type-12 font-medium text-muted-foreground">
            {t("metadata.aggregate.timezone")}
          </dt>
          <dd className="text-foreground">{profile.timezone}</dd>
        </div>
        <div>
          <dt className="text-type-12 font-medium text-muted-foreground">
            {t("metadata.aggregate.updateFrequency")}
          </dt>
          <dd className="text-foreground">{profile.updateFrequency}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-type-12 font-medium text-muted-foreground">
            {t("metadata.aggregate.cancelRefundRules")}
          </dt>
          <dd className="text-foreground">{profile.cancelRefundRules}</dd>
        </div>
      </dl>
      <p className="mt-space-8 text-type-12 text-muted-foreground">
        {t("metadata.aggregate.countingUnit")}: {profile.countingUnit}
        {" · "}
        {t("metadata.aggregate.responsibleTeam")}: {profile.responsibleTeam}
      </p>
      <div className="mt-space-16">
        <h3 className="text-type-14 font-semibold text-foreground">
          {t("metadata.aggregate.syntheticSamplesTitle")}
        </h3>
        <p className="text-type-12 text-muted-foreground">
          {t("metadata.aggregate.syntheticSamplesHint")}
        </p>
        <table className="mt-space-8 w-full text-type-14">
          <thead>
            <tr className="border-b border-border text-left text-type-12 text-muted-foreground">
              <th className="py-space-8 pr-space-8">
                {t("metadata.aggregate.sample.date")}
              </th>
              <th className="py-space-8">
                {t("metadata.aggregate.sample.paidOrders")}
              </th>
            </tr>
          </thead>
          <tbody>
            {profile.syntheticSamples.map(
              (row: AggregateSyntheticSampleRow) => (
                <tr
                  key={row.label}
                  className="border-border/60 border-b"
                  data-testid="aggregate-synthetic-row"
                >
                  <td className="py-space-8 pr-space-8">{row.label}</td>
                  <td className="py-space-8">
                    {row.paidOrderCount}{" "}
                    <span className="text-type-12 text-muted-foreground">
                      ({t("metadata.aggregate.syntheticBadge")})
                    </span>
                  </td>
                </tr>
              )
            )}
          </tbody>
        </table>
      </div>
      <p
        className="mt-space-16 text-type-12 text-muted-foreground"
        data-testid="aggregate-live-query-boundary"
      >
        {t("metadata.aggregate.liveQueryBoundary")}
      </p>
      <p className="mt-space-8 text-type-12 text-muted-foreground">
        {t("metadata.aggregate.missingAggregateFallback")}
      </p>
    </Panel>
  );
}
