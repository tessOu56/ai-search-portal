/**
 * API 契約匯出：Zod schema 與型別。
 * 新增 API 時於此 package 新增 <feature>.contract.ts 並在此 re-export。
 * OpenAPI 產物見 `./generated/openapi-types.js`（由 `pnpm run codegen:openapi` 更新）。
 */

export type {
  AccessApplicationContract,
  AccessPermissionStatus,
  AccessPurpose,
  AccessRequestLifecycleStatus,
  GovernancePolicyError,
  GovernancePolicyErrorCode,
  GovernanceSessionRole,
  PolicyDecisionContract,
  UserRole,
} from "./access-request.contract.js";
export {
  accessApplicationSchema,
  accessPermissionStatusSchema,
  accessPurposeSchema,
  accessRequestLifecycleStatusSchema,
  cancelAccessRequestSchema,
  cancelAccessResponseSchema,
  evaluateAccessResponseSchema,
  governanceDeniedError,
  governanceHitlError,
  governanceInvalidTransitionError,
  governancePolicyErrorCodeSchema,
  governancePolicyErrorSchema,
  governanceSessionRoleSchema,
  metadataAccessEvaluateRequestSchema,
  metadataAccessRequestSchema,
  policyDecisionSchema,
  reviewAccessRequestSchema,
  reviewAccessResponseSchema,
  submitAccessResponseSchema,
  submitDraftAccessRequestSchema,
  userRoleSchema,
} from "./access-request.contract.js";
export type {
  AggregateCatalogProfileContract,
  AggregateSyntheticSampleRow,
} from "./aggregate-catalog-profile.contract.js";
export {
  aggregateCatalogProfileSchema,
  aggregateSyntheticSampleRowSchema,
} from "./aggregate-catalog-profile.contract.js";
export type {
  AnalyticsEventContract,
  AnalyticsEventName,
  WebVitalName,
  WebVitalRating,
  WebVitalReportedEvent,
} from "./analytics.contract.js";
export {
  accessRequestSubmittedEventSchema,
  aiFallbackTakenEventSchema,
  analyticsEventNameSchema,
  analyticsEventSchema,
  analyticsSurfaceSchema,
  answerRenderedEventSchema,
  citationClickedEventSchema,
  hitlIntervenedEventSchema,
  searchSubmittedEventSchema,
  taskCompletedEventSchema,
  webVitalNameSchema,
  webVitalRatingSchema,
  webVitalReportedEventSchema,
} from "./analytics.contract.js";
export type { AuditEventContract } from "./audit.contract.js";
export {
  auditActionSchema,
  auditEventSchema,
  auditOutcomeSchema,
} from "./audit.contract.js";
export type {
  AuthErrorCode,
  AuthErrorResponse,
  AuthRole,
  Principal,
  SessionResponse,
} from "./auth.contract.js";
export {
  authErrorCodeSchema,
  authErrorResponseSchema,
  authRoleSchema,
  principalSchema,
  sessionResponseSchema,
} from "./auth.contract.js";
export type {
  CatalogSearchBffResponse,
  CatalogSearchBffRow,
  CatalogSearchTraceHop,
  SearchTimeoutIncidentArtifact,
} from "./catalog-search-trace.contract.js";
export {
  catalogSearchBffResponseSchema,
  catalogSearchBffRowSchema,
  catalogSearchOutcomeSchema,
  catalogSearchTraceHopSchema,
  catalogSearchTraceLayerSchema,
  searchTimeoutIncidentArtifactSchema,
  searchTimeoutIncidentRowSchema,
} from "./catalog-search-trace.contract.js";
export type {
  ChatAgentMode,
  ChatQueryParams,
  InternalRagStepPayload,
  LuiNextAction,
} from "./chat.contract.js";
export {
  chatAgentModeSchema,
  chatQueryParamsSchema,
  internalChunkPayloadSchema,
  internalRagStepPayloadSchema,
  internalToolStatusPayloadSchema,
  luiNextActionSchema,
  luiSourceSchema,
  mapInternalSseToStable,
  stableChatErrorSchema,
  stableChatFinalSchema,
  stableChatMetaSchema,
  stableToolStatusSchema,
} from "./chat.contract.js";
export {
  CHAT_REQUEST_ID_HEADER,
  chatRequestIdSchema,
  parseChatRequestId,
  resolveChatRequestId,
} from "./chat-request-id.js";
export type {
  ContextGlossaryTermContract,
  ContextMetricContract,
  ContextPackManifestContract,
  ContextRecentChangeContract,
  DomainBindingContract,
} from "./context.contract.js";
export {
  contextGlossaryTermSchema,
  contextMetricSchema,
  contextPackManifestSchema,
  contextRecentChangeSchema,
  DEFAULT_CONTEXT_PACK_ID,
  domainBindingSchema,
  domainBindingsFileSchema,
  getContextBindingsResponseSchema,
  getContextMetricResponseSchema,
  listContextPacksResponseSchema,
  resolvedDomainBindingSchema,
} from "./context.contract.js";
export type { DatasetCatalogProfileContract } from "./dataset-catalog-profile.contract.js";
export { datasetCatalogProfileSchema } from "./dataset-catalog-profile.contract.js";
export type {
  DataCompletenessContract,
  DomainFacetsContract,
  MetricValueContract,
  MetricValueTypeContract,
  MonetaryAmountContract,
  RegionRefContract,
  TimeWindowContract,
} from "./domain-facets.contract.js";
export {
  dataCompletenessSchema,
  domainFacetsSchema,
  metricValueSchema,
  metricValueTypeSchema,
  monetaryAmountSchema,
  regionRefSchema,
  timeWindowSchema,
} from "./domain-facets.contract.js";
export type {
  components,
  operations,
  paths,
} from "./generated/openapi-types.js";
export type { GenUiDocumentContract, GenUiNodeType } from "./genui.contract.js";
export {
  genUiDocumentSchema,
  genUiNodeSchema,
  genUiNodeTypeSchema,
  lineageGraphPropsSchema,
  metadataColumnsTablePropsSchema,
  metadataPermissionPreviewPropsSchema,
  metadataSummaryCardPropsSchema,
} from "./genui.contract.js";
export type {
  AccessRequestListFacetQuery,
  AuditListFacetQuery,
  GovernanceAccessListQuery,
  GovernanceAppliedFilters,
  GovernanceAuditListQuery,
  GovernanceListMeta,
} from "./governance-list.contract.js";
export {
  accessRequestListFacetQuerySchema,
  accessRequestListQueryFromSearchParams,
  auditListFacetQuerySchema,
  auditListQueryFromSearchParams,
  GOVERNANCE_LIST_LIMIT_MAX,
  GOVERNANCE_LIST_LIMIT_MIN,
  governanceAppliedFiltersSchema,
  governanceDateWindowQuerySchema,
  governanceListLimitSchema,
  governanceListMetaSchema,
  governanceListQueryErrorCodeSchema,
  governanceListQuerySchema,
  governanceListUsesCursorMode,
  governanceOpaqueCursorSchema,
  listAccessApplicationsResponseSchema,
  listAuditEventsResponseSchema,
} from "./governance-list.contract.js";
export type {
  IndustryStandardEntry,
  KnowledgeIndustryStandardCode,
} from "./industry-codes.js";
export {
  INDUSTRY_STANDARD_REGISTRY,
  inferIndustryFacetsFromText,
  knowledgeIndustryStandardCodeSchema,
  listIndustryStandards,
  normalizeIndustryStandard,
  standardsMatch,
} from "./industry-codes.js";
export type { MockItemContract } from "./items.contract.js";
export {
  createItemRequestSchema,
  errorResponseSchema,
  getItemResponseSchema,
  listItemsResponseSchema,
  mockItemSchema,
  updateItemRequestSchema,
} from "./items.contract.js";
export type {
  KnowledgeChunkContract,
  KnowledgeChunkKind,
  KnowledgeClassification,
  KnowledgeGlossaryEntryContract,
  KnowledgeIndustryFacets,
  KnowledgeMaterial,
  KnowledgeNarrativeEntryContract,
  KnowledgeOpsEntryContract,
  KnowledgeProductType,
  KnowledgeSearchQuery,
  KnowledgeSearchResponse,
  KnowledgeTechnique,
} from "./knowledge.contract.js";
export {
  knowledgeChunkKindSchema,
  knowledgeChunkSchema,
  knowledgeClassificationSchema,
  knowledgeGlossaryEntrySchema,
  knowledgeIndustryFacetsSchema,
  knowledgeMaterialSchema,
  knowledgeNarrativeEntrySchema,
  knowledgeOpsEntrySchema,
  knowledgeProductTypeSchema,
  knowledgeSearchFacetsSchema,
  knowledgeSearchQuerySchema,
  knowledgeSearchResponseSchema,
  knowledgeTechniqueSchema,
} from "./knowledge.contract.js";
export type { McpArgsParseResult, McpToolName } from "./mcp.contract.js";
export {
  MCP_TOOL_ARG_SCHEMAS,
  MCP_TOOL_METADATA,
  MCP_TOOL_NAME_GET,
  MCP_TOOL_NAME_LINEAGE,
  MCP_TOOL_NAME_POLICY,
  MCP_TOOL_NAME_SEARCH,
  MCP_TOOL_NAMES,
  mcpClientMetaSchema,
  mcpDiscoverSchema,
  mcpMetadataGetArgsSchema,
  mcpMetadataLineageArgsSchema,
  mcpMetadataSearchArgsSchema,
  mcpPolicyEvaluateArgsSchema,
  mcpTaskEventSchema,
  mcpToolNameSchema,
  mcpToolsCallRequestSchema,
  mcpToolsCallResponseSchema,
  parseMcpToolArguments,
} from "./mcp.contract.js";
export type {
  MetadataAssetDetailContract,
  MetadataAssetSummaryContract,
  MetadataAssetType,
  MetadataColumnContract,
} from "./metadata.contract.js";
export {
  getMetadataAssetResponseSchema,
  listMetadataResponseSchema,
  metadataAssetDetailSchema,
  metadataAssetSummarySchema,
  metadataAssetTypeSchema,
  metadataColumnSchema,
  metadataLineageResponseSchema,
  metadataPaginationSchema,
} from "./metadata.contract.js";
export type {
  NxPlaygroundEventCollectorContract,
  NxPlaygroundEventLocale,
  NxPlaygroundEventSourcesFile,
  NxPlaygroundEventSourcesProvenance,
  NxPlaygroundFreshnessMode,
  NxPlaygroundMuseumCollectorId,
  NxPlaygroundOfficialLinkResolution,
} from "./nx-playground-event-source.contract.js";
export {
  buildNxPlaygroundEventPortalPath,
  isNxPlaygroundOfficialHostAllowed,
  NX_PLAYGROUND_EVENT_ID_PATTERN,
  NX_PLAYGROUND_EVENT_SOURCE_ACCEPTANCE_ID,
  NX_PLAYGROUND_MUSEUM_COLLECTOR_IDS,
  nxPlaygroundEventCollectorSchema,
  nxPlaygroundEventSourcesFileSchema,
  nxPlaygroundEventSourcesProvenanceSchema,
  nxPlaygroundFreshnessModeSchema,
  parseNxPlaygroundEventLocale,
  parseNxPlaygroundEventSourcesFile,
  resolveNxPlaygroundOfficialUrl,
  sanitizeNxPlaygroundEventId,
} from "./nx-playground-event-source.contract.js";
export type {
  HealthResponse,
  StructuredApiError,
} from "./observability.contract.js";
export {
  apiAgentModeSchema,
  apiAuthModeSchema,
  apiStorageModeSchema,
  buildStructuredApiError,
  healthResponseSchema,
  structuredApiErrorSchema,
} from "./observability.contract.js";
export type {
  PlinthProductAvailability,
  PlinthProductMirrorContract,
  PlinthProductsPackFile,
  PlinthProductsProvenance,
} from "./plinth-product.contract.js";
export {
  parsePlinthProductsPackFile,
  PLINTH_MIRROR_ACCEPTANCE_PRODUCT_ID,
  PLINTH_PRODUCT_DEEPLINK_ACCEPTANCE_ID,
  plinthProductAvailabilitySchema,
  plinthProductMirrorSchema,
  plinthProductsFileSchema,
  plinthProductsFromPackFile,
  plinthProductsPackFileSchema,
  plinthProductsProvenanceSchema,
} from "./plinth-product.contract.js";
export type { PortalAudience } from "./portal-audience.contract.js";
export {
  parsePortalAudience,
  PORTAL_AUDIENCE_DEFAULT,
  portalAudienceSchema,
} from "./portal-audience.contract.js";
export type { PublicPartnerApiProfileContract } from "./public-partner-api-profile.contract.js";
export { publicPartnerApiProfileSchema } from "./public-partner-api-profile.contract.js";
export type {
  AgentGovernedToolName,
  AgentToolName,
  ToolContractDefinition,
  ToolMetadataContract,
  ToolRiskLevel,
} from "./tool.contract.js";
export {
  AGENT_GOVERNED_TOOL_METADATA,
  agentGovernedToolNameSchema,
  toolAccessRequestDraftInputSchema,
  toolAccessRequestDraftOutputSchema,
  toolAccessRequestSubmitInputSchema,
  toolAccessRequestSubmitOutputSchema,
} from "./tool.contract.js";
export {
  AGENT_TOOL_METADATA,
  agentToolNameSchema,
  defineToolContract,
  toolContextBindingsInputSchema,
  toolContextBindingsOutputSchema,
  toolContextResolveMetricInputSchema,
  toolContextResolveMetricOutputSchema,
  toolItemsLookupInputSchema,
  toolItemsLookupOutputSchema,
  toolMetadataLookupInputSchema,
  toolMetadataLookupOutputSchema,
  toolMetadataSchema,
  toolRagSearchHitSchema,
  toolRagSearchInputSchema,
  toolRagSearchOutputSchema,
  toolRiskLevelSchema,
} from "./tool.contract.js";
export type {
  ToolExecutionContext,
  ToolExecutionError,
  ToolExecutionErrorCode,
  ToolExecutionResult,
} from "./tool-execution.contract.js";
export {
  toolExecutionContextSchema,
  toolExecutionErrorCodeSchema,
  toolExecutionErrorSchema,
  toolExecutionResultSchema,
} from "./tool-execution.contract.js";
