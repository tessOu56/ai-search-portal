import type { PublicPartnerApiProfileContract } from "@ai-search-portal/contracts";

import { Panel } from "~/components/ui/Panel";
import { useI18n } from "~/shared/i18n/context";

type PublicPartnerApiProfilePanelProps = {
  profile: PublicPartnerApiProfileContract;
  assetName: string;
};

/**
 * External-partner API documentation surface (no internal policy simulator).
 * Surface: data / developer.
 */
export function PublicPartnerApiProfilePanel({
  profile,
  assetName,
}: PublicPartnerApiProfilePanelProps) {
  const { t, locale } = useI18n();
  return (
    <Panel
      className="space-y-space-16"
      data-testid="metadata-external-partner-api-panel"
    >
      <div className="space-y-space-4">
        <h2 className="text-type-16 font-semibold text-foreground">
          {t("metadata.externalPartner.title")}
        </h2>
        <p className="text-type-14 text-muted-foreground">
          {t("metadata.externalPartner.lead", { api: assetName })}
        </p>
      </div>
      <dl className="gap-space-12 grid sm:grid-cols-2">
        <div>
          <dt className="text-type-12 font-medium text-muted-foreground">
            {t("catalog.audience.externalPartners.apiVersion")}
          </dt>
          <dd className="font-mono text-type-14">{profile.apiVersion}</dd>
        </div>
        <div>
          <dt className="text-type-12 font-medium text-muted-foreground">
            {t("catalog.audience.externalPartners.endpoint")}
          </dt>
          <dd className="font-mono text-type-14">
            {profile.httpMethod} {profile.path}
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-type-12 font-medium text-muted-foreground">
            {t("catalog.audience.externalPartners.auth")}
          </dt>
          <dd className="text-type-14">{profile.authModel}</dd>
        </div>
      </dl>
      <div>
        <p className="text-type-12 font-medium text-muted-foreground">
          {t("catalog.audience.externalPartners.sample")}
        </p>
        <pre
          className="bg-muted/40 p-space-12 mt-space-8 overflow-x-auto rounded-md border border-border font-mono text-type-12"
          data-testid="metadata-external-partner-api-sample"
        >
          {JSON.stringify(profile.syntheticSampleJson ?? {}, null, 2)}
        </pre>
      </div>
      <ol className="pl-space-20 list-decimal space-y-space-4 text-type-14">
        {profile.onboardingNextSteps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <p className="text-type-12 text-muted-foreground">
        {locale === "zh-TW"
          ? t("catalog.audience.externalPartners.fullDocsZh")
          : t("catalog.audience.externalPartners.fullDocsEn")}
      </p>
    </Panel>
  );
}
