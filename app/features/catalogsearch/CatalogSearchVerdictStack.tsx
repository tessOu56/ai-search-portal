import type { CatalogPrimaryVerdict } from "./catalog-primary-verdict";
import type { CatalogSearchViewModel } from "./catalog-search.types";
import { CatalogPrimaryVerdictPanel } from "./CatalogPrimaryVerdictPanel";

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
  return (
    <>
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
