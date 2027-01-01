import type {
  DecisionStatus,
} from '@resonance-proxy/shared';

export interface AgentRecord {
  id: string;
  name: string;
  agentType: string;
  apiKeyHash: string;
  orgId: string;
  isActive: boolean;
}

export interface CreateDecisionInput {
  correlationId: string;
  agentId: string;
  orgId: string;
  domain: string;
  priority: string;
  riskLevel: string;
  financialExposure: number | null;
  action: string;
  policyRef: string;
  explanation: string;
  regulatoryRefs: string[];
  toolName: string;
  summary: string;
  vendor: string | null;
  status: DecisionStatus;
  batchId: string | null;
  resolvedAt: Date | null;
}

export interface DecisionRecord {
  id: string;
  correlationId: string;
  status: string;
  action: string;
  batchId: string | null;
}

export interface CreateBatchInput {
  orgId: string;
  windowStart: Date;
  windowEnd: Date;
  domain: string | null;
}

export interface BatchRecord {
  id: string;
  orgId: string;
  windowStart: Date;
  windowEnd: Date;
  domain: string | null;
  status: string;
}

export interface CreateAuditInput {
  correlationId: string | null;
  eventType: string;
  actor: string;
  details: string;
}

export interface AgentRepository {
  findByApiKeyHash(hash: string): Promise<AgentRecord | null>;
}

export interface DecisionRepository {
  create(data: CreateDecisionInput): Promise<DecisionRecord>;
  findById(id: string): Promise<DecisionRecord | null>;
}

export interface BatchRepository {
  findOpenBatch(orgId: string, domain: string | null, now: Date): Promise<BatchRecord | null>;
  create(data: CreateBatchInput): Promise<BatchRecord>;
  /** Atomic find-or-create to prevent TOCTOU race conditions under concurrent requests */
  findOrCreate(orgId: string, domain: string | null, now: Date, windowEnd: Date): Promise<BatchRecord>;
}

export interface AuditRepository {
  create(data: CreateAuditInput): Promise<void>;
}
