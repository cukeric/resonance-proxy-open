// Auth utilities
export { hashApiKey, generateApiKey, verifyApiKeyHash } from './auth/api-key.js';

// Configuration
export { validateEnv } from './config/env.js';
export type { Env } from './config/env.js';
export {
  APP_NAME,
  APP_VERSION,
  DEFAULT_BATCH_INTERVAL_MINUTES,
  DEFAULT_PROXY_PORT,
  DASHBOARD_POLL_INTERVAL_MS,
  MAX_PAGE_SIZE,
  DEFAULT_PAGE_SIZE,
  AGENT_RATE_LIMIT_PER_MINUTE,
  RULE_OPERATORS,
} from './config/constants.js';
export type { RuleOperator } from './config/constants.js';

// Logger
export { logger, createCorrelationLogger } from './logger.js';
export type { Logger } from './logger.js';

// Decision types
export type {
  DecisionAction,
  DecisionStatus,
  DecisionPriority,
  RiskLevel,
  DecisionClassification,
  DecisionSummary,
  Decision,
  ReviewAction,
  Review,
  Batch,
  AuditLogEntry,
} from './types/decision.js';

// MCP types
export type {
  JsonRpcRequest,
  JsonRpcSuccessResponse,
  JsonRpcErrorResponse,
  JsonRpcResponse,
  McpToolCallParams,
  McpToolCallRequest,
  ProxyPendingResponse,
  ProxyBlockedError,
} from './types/mcp.js';
export { isMcpToolCall } from './types/mcp.js';

// API types
export type {
  PaginationMeta,
  ApiSuccessResponse,
  ApiPaginatedResponse,
  ApiErrorDetail,
  ApiErrorResponse,
  ApiResponse,
  ApiErrorCode,
} from './types/api.js';
export { isApiError, API_ERROR_CODES } from './types/api.js';

// Policy engine
export { parsePolicy, loadPolicyFile } from './policy/parser.js';
export { evaluateCondition, evaluateRule } from './policy/evaluator.js';
export { matchPolicy } from './policy/matcher.js';
export type { PolicyFile, PolicyRule, PolicyCondition, PolicyDefaults, DomainRules } from './policy/types.js';
export { policyFileSchema } from './policy/types.js';

// Database client
export { prisma } from './db/client.js';
