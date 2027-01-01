import { describe, it, expect } from 'vitest';
import { parsePolicy } from '@resonance-proxy/shared';
import { createClassifier } from '../../packages/proxy/src/interceptor/classifier.js';
import { createBatchManager } from '../../packages/proxy/src/batch/manager.js';
import { createAuditWriter } from '../../packages/proxy/src/audit/writer.js';
import { createDecisionRouter } from '../../packages/proxy/src/interceptor/router.js';
import type {
  DecisionRepository,
  DecisionRecord,
  CreateDecisionInput,
  BatchRepository,
  BatchRecord,
  CreateBatchInput,
  AuditRepository,
  CreateAuditInput,
} from '../../packages/proxy/src/repositories/types.js';

const POLICY_YAML = `
version: "1.0"
organization: "integration-test"
defaults:
  batchIntervalMinutes: 60
  defaultAction: batch
  defaultPriority: standard
  defaultRisk: medium
toolDomainMap:
  create_purchase_order: procurement
  reallocate_budget: finance
domains:
  procurement:
    rules:
      - name: "high-value"
        conditions:
          - field: financialExposure
            operator: gt
            value: 5000
        action: escalate
        priority: critical
        risk: high
        explanation: "High value purchase requires approval"
      - name: "low-value"
        conditions:
          - field: financialExposure
            operator: lte
            value: 5000
        action: auto_approve
        priority: low
        risk: low
        explanation: "Low value auto-approved"
  finance:
    rules:
      - name: "budget-reallocation"
        conditions:
          - field: toolName
            operator: eq
            value: "reallocate_budget"
        action: escalate
        priority: critical
        risk: high
        explanation: "Budget reallocation requires approval"
  general:
    rules:
      - name: "catch-all"
        conditions: []
        action: batch
        priority: standard
        risk: low
        explanation: "Unclassified — batched"
`;

function createInMemoryRepos(): {
  decisionRepo: DecisionRepository;
  batchRepo: BatchRepository;
  auditRepo: AuditRepository;
  decisions: Array<CreateDecisionInput & { id: string }>;
  batches: BatchRecord[];
  auditEntries: CreateAuditInput[];
} {
  const decisions: Array<CreateDecisionInput & { id: string }> = [];
  const batches: BatchRecord[] = [];
  const auditEntries: CreateAuditInput[] = [];
  let decisionCounter = 0;
  let batchCounter = 0;

  const decisionRepo: DecisionRepository = {
    async create(data: CreateDecisionInput): Promise<DecisionRecord> {
      decisionCounter++;
      const id = `dec-${decisionCounter}`;
      decisions.push({ ...data, id });
      return { id, correlationId: data.correlationId, status: data.status, action: data.action, batchId: data.batchId };
    },
  };

  const batchRepo: BatchRepository = {
    async findOpenBatch(orgId, domain, now): Promise<BatchRecord | null> {
      return batches.find(
        (b) => b.orgId === orgId && b.domain === domain && b.status === 'OPEN' && b.windowEnd > now,
      ) ?? null;
    },
    async create(data: CreateBatchInput): Promise<BatchRecord> {
      batchCounter++;
      const record: BatchRecord = { id: `batch-${batchCounter}`, ...data, status: 'OPEN' };
      batches.push(record);
      return record;
    },
    async findOrCreate(orgId, domain, now, windowEnd): Promise<BatchRecord> {
      const found = batches.find(
        (b) => b.orgId === orgId && b.domain === domain && b.status === 'OPEN' && b.windowEnd > now,
      );
      if (found) return found;
      batchCounter++;
      const record: BatchRecord = { id: `batch-${batchCounter}`, orgId, windowStart: now, windowEnd, domain, status: 'OPEN' };
      batches.push(record);
      return record;
    },
  };

  const auditRepo: AuditRepository = {
    async create(data: CreateAuditInput): Promise<void> {
      auditEntries.push(data);
    },
  };

  return { decisionRepo, batchRepo, auditRepo, decisions, batches, auditEntries };
}

describe('Proxy Flow Integration', () => {
  it('high-value purchase → ESCALATE → decision persisted → batch assigned → audit logged', async () => {
    const policy = parsePolicy(POLICY_YAML);
    const repos = createInMemoryRepos();

    const classifier = createClassifier(policy);
    const batchManager = createBatchManager(repos.batchRepo, policy.defaults.batchIntervalMinutes);
    const auditWriter = createAuditWriter(repos.auditRepo);
    const router = createDecisionRouter({
      classifier,
      decisionRepo: repos.decisionRepo,
      batchManager,
      auditWriter,
    });

    const result = await router.route({
      toolName: 'create_purchase_order',
      args: { financialExposure: 7500, vendor: 'Acme' },
      agentId: 'agent-1',
      orgId: 'org-1',
      correlationId: 'corr-1',
    });

    expect(result.action).toBe('ESCALATE');
    expect(result.status).toBe('PENDING');
    expect(result.priority).toBe('CRITICAL');
    expect(result.batchId).toBe('batch-1');

    expect(repos.decisions).toHaveLength(1);
    expect(repos.decisions[0]!.toolName).toBe('create_purchase_order');
    expect(repos.decisions[0]!.status).toBe('PENDING');
    expect(repos.decisions[0]!.batchId).toBe('batch-1');

    expect(repos.batches).toHaveLength(1);
    expect(repos.batches[0]!.orgId).toBe('org-1');
    expect(repos.batches[0]!.domain).toBe('procurement');

    expect(repos.auditEntries).toHaveLength(2);
    expect(repos.auditEntries[0]!.eventType).toBe('decision.created');
    expect(repos.auditEntries[1]!.eventType).toBe('batch.assigned');
  });

  it('low-value purchase → AUTO_APPROVE → resolved immediately → no batch', async () => {
    const policy = parsePolicy(POLICY_YAML);
    const repos = createInMemoryRepos();

    const classifier = createClassifier(policy);
    const batchManager = createBatchManager(repos.batchRepo, policy.defaults.batchIntervalMinutes);
    const auditWriter = createAuditWriter(repos.auditRepo);
    const router = createDecisionRouter({
      classifier,
      decisionRepo: repos.decisionRepo,
      batchManager,
      auditWriter,
    });

    const result = await router.route({
      toolName: 'create_purchase_order',
      args: { financialExposure: 200 },
      agentId: 'agent-1',
      orgId: 'org-1',
      correlationId: 'corr-2',
    });

    expect(result.action).toBe('AUTO_APPROVE');
    expect(result.status).toBe('AUTO_APPROVED');
    expect(result.batchId).toBeNull();
    expect(repos.batches).toHaveLength(0);
    expect(repos.auditEntries).toHaveLength(1);
  });

  it('multiple batched decisions share the same batch window', async () => {
    const policy = parsePolicy(POLICY_YAML);
    const repos = createInMemoryRepos();

    const classifier = createClassifier(policy);
    const batchManager = createBatchManager(repos.batchRepo, policy.defaults.batchIntervalMinutes);
    const auditWriter = createAuditWriter(repos.auditRepo);
    const router = createDecisionRouter({
      classifier,
      decisionRepo: repos.decisionRepo,
      batchManager,
      auditWriter,
    });

    await router.route({
      toolName: 'create_purchase_order',
      args: { financialExposure: 6000 },
      agentId: 'agent-1',
      orgId: 'org-1',
      correlationId: 'corr-3',
    });

    await router.route({
      toolName: 'create_purchase_order',
      args: { financialExposure: 8000 },
      agentId: 'agent-1',
      orgId: 'org-1',
      correlationId: 'corr-4',
    });

    expect(repos.batches).toHaveLength(1);
    expect(repos.decisions[0]!.batchId).toBe('batch-1');
    expect(repos.decisions[1]!.batchId).toBe('batch-1');
  });

  it('unknown tool → general catch-all → BATCH', async () => {
    const policy = parsePolicy(POLICY_YAML);
    const repos = createInMemoryRepos();

    const classifier = createClassifier(policy);
    const batchManager = createBatchManager(repos.batchRepo, policy.defaults.batchIntervalMinutes);
    const auditWriter = createAuditWriter(repos.auditRepo);
    const router = createDecisionRouter({
      classifier,
      decisionRepo: repos.decisionRepo,
      batchManager,
      auditWriter,
    });

    const result = await router.route({
      toolName: 'send_email',
      args: { recipient: 'user@example.com' },
      agentId: 'agent-1',
      orgId: 'org-1',
      correlationId: 'corr-5',
    });

    expect(result.action).toBe('BATCH');
    expect(result.status).toBe('PENDING');
  });
});
