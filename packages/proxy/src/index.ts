// Auth
export { createAgentAuthenticator } from './auth/agent-auth.js';
export type { AgentAuthenticator } from './auth/agent-auth.js';

// Interceptor
export { createClassifier } from './interceptor/classifier.js';
export type { Classifier } from './interceptor/classifier.js';

export { createDecisionRouter } from './interceptor/router.js';
export type { DecisionRouter, RouteInput, RouteResult } from './interceptor/router.js';

// Batch
export { createBatchManager } from './batch/manager.js';
export type { BatchManager } from './batch/manager.js';

// Audit
export { createAuditWriter } from './audit/writer.js';
export type { AuditWriter } from './audit/writer.js';

// MCP Server
export { createProxyMcpServer } from './mcp/proxy-server.js';

// Repository types
export type {
  AgentRepository,
  DecisionRepository,
  BatchRepository,
  AuditRepository,
} from './repositories/types.js';
