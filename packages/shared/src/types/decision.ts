/**
 * Decision types matching the Prisma schema fields exactly.
 * These are the TypeScript representations of the Decision model.
 */

/** How the proxy should handle this decision */
export type DecisionAction = 'AUTO_APPROVE' | 'BATCH' | 'BLOCK' | 'ESCALATE';

/** Current lifecycle status of a decision */
export type DecisionStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'DEFERRED'
  | 'AUTO_APPROVED'
  | 'BLOCKED';

/** Priority level for human review */
export type DecisionPriority = 'CRITICAL' | 'STANDARD' | 'LOW';

/** Risk assessment level */
export type RiskLevel = 'HIGH' | 'MEDIUM' | 'LOW';

/** Result of the policy engine classifying an MCP message */
export interface DecisionClassification {
  /** Which governance domain this decision belongs to */
  domain: string;
  /** Review priority */
  priority: DecisionPriority;
  /** Risk assessment */
  riskLevel: RiskLevel;
  /** Financial value involved, if applicable */
  financialExposure: number | null;
  /** How the proxy should handle this */
  action: DecisionAction;
  /** Reference to the policy rule that matched */
  policyRef: string;
  /** Human-readable explanation of why this classification was applied */
  explanation: string;
  /** Regulatory framework IDs from the policy compliance.rule_mapping */
  regulatoryRefs: string[];
}

/** Summary of the MCP tool call payload — stored instead of full payload to save storage */
export interface DecisionSummary {
  /** MCP tool name (e.g. "create_purchase_order") */
  toolName: string;
  /** Governance domain (e.g. "procurement", "finance") */
  domain: string;
  /** Financial value if present in the tool arguments */
  financialExposure: number | null;
  /** Vendor name if present */
  vendor: string | null;
  /** One-line human-readable description */
  summary: string;
}

/** Full decision record as stored in the database */
export interface Decision {
  id: string;
  correlationId: string;
  agentId: string;
  orgId: string;
  // Classification
  domain: string;
  priority: DecisionPriority;
  riskLevel: RiskLevel;
  financialExposure: number | null;
  action: DecisionAction;
  policyRef: string;
  explanation: string;
  regulatoryRefs: string[];
  // Payload summary
  toolName: string;
  summary: string;
  vendor: string | null;
  // State
  status: DecisionStatus;
  batchId: string | null;
  version: number;
  createdAt: Date;
  resolvedAt: Date | null;
}

/** Review action taken by a human reviewer */
export type ReviewAction = 'APPROVED' | 'REJECTED' | 'DEFERRED';

/** A human review record */
export interface Review {
  id: string;
  decisionId: string;
  userId: string;
  action: ReviewAction;
  note: string | null;
  createdAt: Date;
}

/** Batch of decisions grouped by time window */
export interface Batch {
  id: string;
  orgId: string;
  windowStart: Date;
  windowEnd: Date;
  domain: string | null;
  status: 'OPEN' | 'CLOSED' | 'REVIEWED';
  createdAt: Date;
  closedAt: Date | null;
}

/** Audit log entry */
export interface AuditLogEntry {
  id: string;
  correlationId: string | null;
  eventType: string;
  actor: string;
  details: string;
  createdAt: Date;
}
