import { useI18n } from "~/shared/i18n/context";

/**
 * Required disclosure for the Metalcraft synthetic catalog demo.
 * Surface: product (all signed-in and anonymous views).
 */
export function SampleWorkspaceBanner() {
  const { t } = useI18n();
  return (
    <div
      className="bg-muted/40 border-b border-border px-space-16 py-space-8 text-center text-type-12 text-muted-foreground md:text-type-14"
      data-testid="sample-workspace-banner"
      role="note"
    >
      <p className="font-medium text-foreground">{t("banner.sample.title")}</p>
      <p>{t("banner.sample.body")}</p>
    </div>
  );
}
