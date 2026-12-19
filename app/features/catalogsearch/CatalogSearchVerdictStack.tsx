import type { CatalogPrimaryVerdict } from "./catalog-primary-verdict";
import type { CatalogSearchViewModel } from "./catalog-search.types";
import { CatalogPrimaryVerdictPanel } from "./CatalogPrimaryVerdictPanel";
import { CatalogSearchResiliencePanel } from "./CatalogSearchResiliencePanel";

type Translate = (key: string, vars?: Record<string, string>) => string;

export function CatalogSearchVerdictStack({
  model,
  primaryVerdict,
  t,
}: {
  model: CatalogSearchViewModel;
  primaryVerdict: CatalogPrimaryVerdict | null;
  t: Translate;
}) {
  const execution = model.catalogExecution;
  return (
    <>
      {execution && execution.kind !== "ready" ? (
        <CatalogSearchResiliencePanel model={model} execution={execution} />
      ) : null}
      {primaryVerdict && primaryVerdict.kind !== "accessible" ? (
        <CatalogPrimaryVerdictPanel
          verdict={primaryVerdict}
          model={model}
          t={t}
        />
      ) : null}
    </>
  );
}
