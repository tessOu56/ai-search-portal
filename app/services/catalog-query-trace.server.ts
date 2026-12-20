import { trace } from "@opentelemetry/api";
import {
  ConsoleSpanExporter,
  SimpleSpanProcessor,
  TracerProvider,
} from "@opentelemetry/sdk-trace";

const TRACER_NAME = "ai-search-portal.catalog";

let providerReady = false;

function previewTraceEnabled(): boolean {
  return process.env.CATALOG_PREVIEW_TRACE === "1";
}

function ensureProvider(): void {
  if (providerReady || !previewTraceEnabled()) return;
  const provider = new TracerProvider({
    spanProcessors: [
      new SimpleSpanProcessor({ exporter: new ConsoleSpanExporter() }),
    ],
  });
  trace.setGlobalTracerProvider(provider);
  providerReady = true;
}

export type CatalogTraceAttributes = {
  packId: string;
  queryLength: number;
  metadataCount?: number;
  knowledgeCount?: number;
  externalCount?: number;
};

/**
 * Trace one preview catalog query. Attributes omit the raw question, emails,
 * and credentials. Disabled unless CATALOG_PREVIEW_TRACE=1.
 */
export function traceCatalogStage<T>(
  stage:
    | "catalog.search"
    | "catalog.index"
    | "catalog.knowledge"
    | "catalog.external",
  attributes: CatalogTraceAttributes,
  run: () => T
): T {
  if (!previewTraceEnabled()) return run();
  ensureProvider();
  const tracer = trace.getTracer(TRACER_NAME);
  return tracer.startActiveSpan(stage, (span) => {
    span.setAttribute("catalog.pack_id", attributes.packId);
    span.setAttribute("catalog.query_length", attributes.queryLength);
    if (attributes.metadataCount != null) {
      span.setAttribute("catalog.metadata_count", attributes.metadataCount);
    }
    if (attributes.knowledgeCount != null) {
      span.setAttribute("catalog.knowledge_count", attributes.knowledgeCount);
    }
    if (attributes.externalCount != null) {
      span.setAttribute("catalog.external_count", attributes.externalCount);
    }
    try {
      return run();
    } finally {
      span.end();
    }
  });
}
