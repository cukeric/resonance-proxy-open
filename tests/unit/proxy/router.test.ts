import { describe, it, expect } from 'vitest';
import { createDecisionRouter } from '../../packages/proxy/src/interceptor/router.js';
import type { Classifier } from '../../packages/proxy/src/interceptor/classifier.js';
import type { BatchManager } from '../../packages/proxy/src/batch/manager.js';
import type { AuditWriter } from '../../packages/proxy/src/audit/writer.js';
import type { DecisionRepository, DecisionRecord, CreateDecisionInput } from '../../packages/proxy/src/repositories/types.js';
import type { DecisionClassification, DecisionSummary } from '@resonance-proxy/shared';

function mockClassifier(overrides: Partial<DecisionClassification> = {}): Classifier {
  return {
    classify(): DecisionClassification {
      return {
        domain: 'procurement',
        priority: 'STANDARD',
        riskLevel: 'MEDIUM',
        financialExposure: 1000,
        action: 'BATCH',
        policyRef: 'procurement.test-rule',
        explanation: 'Test explanation',
        ...overrides,
      };
    },
    buildSummary(toolName: string): DecisionSummary {
      return {
        toolName,
        domain: '',
        financialExposure: 1000,
        vendor: null,
        summary: `Tool: ${toolName}`,
      };
    },
  };
}

function mockDecisionRepo(): DecisionRepository & { created: CreateDecisionInput[] } {
  const created: CreateDecisionInput[] = [];
  let counter = 0;
  return {
    created,
    async create(data: CreateDecisionInput): Promise<DecisionRecord> {
      created.push(data);
      counter++;
      return {
        id: `dec-${counter}`,
        correlationId: data.correlationId,
        status: data.status,
        action: data.action,
        batchId: data.batchId,
      };
    },
  };
}

function mockBatchManager(): BatchManager {
  return {
    async findOrCreateBatch(orgId, domain) {
      return {
        id: 'batch-1',
        orgId,
        windowStart: new Date(),
        windowEnd: new Date(),
        domain,
        status: 'OPEN',
      };
    },
  };
}

function mockAuditWriter(): AuditWriter & { events: Array<Record<string, unknown>> } {
  const events: Array<Record<string, unknown>> = [];
  return {
    events,
    async decisionCreated(e) { events.push({ type: 'decision.created', ...e }); },
    async agentAuthenticated(e) { events.push({ type: 'agent.authenticated', ...e }); },
    async batchAssigned(e) { events.push({ type: 'batch.assigned', ...e }); },
  };
}

describe('DecisionRouter', () => {
  it('routes AUTO_APPROVE → status AUTO_APPROVED, no batch, resolvedAt set', async () => {
    const decisionRepo = mockDecisionRepo();
    const audit = mockAuditWriter();
    const router = createDecisionRouter({
      classifier: mockClassifier({ action: 'AUTO_APPROVE' }),
      decisionRepo,
      batchManager: mockBatchManager(),
      auditWriter: audit,
    });

    const result = await router.route({
      toolName: 'create_purchase_order',
      args: { financialExposure: 200 },
      agentId: 'agent-1',
      orgId: 'org-1',
      correlationId: 'corr-1',
    });

    expect(result.action).toBe('AUTO_APPROVE');
    expect(result.status).toBe('AUTO_APPROVED');
    expect(decisionRepo.created[0]!.batchId).toBeNull();
    expect(decisionRepo.created[0]!.resolvedAt).not.toBeNull();
    expect(audit.events).toHaveLength(1);
    expect(audit.events[0]!.type).toBe('decision.created');
  });

  it('routes BATCH → status PENDING, assigned to batch', async () => {
    const decisionRepo = mockDecisionRepo();
    const audit = mockAuditWriter();
    const router = createDecisionRouter({
      classifier: mockClassifier({ action: 'BATCH' }),
      decisionRepo,
      batchManager: mockBatchManager(),
      auditWriter: audit,
    });

    const result = await router.route({
      toolName: 'create_purchase_order',
      args: { financialExposure: 3000 },
      agentId: 'agent-1',
      orgId: 'org-1',
      correlationId: 'corr-2',
    });

    expect(result.action).toBe('BATCH');
    expect(result.status).toBe('PENDING');
    expect(decisionRepo.created[0]!.batchId).toBe('batch-1');
    expect(decisionRepo.created[0]!.resolvedAt).toBeNull();
    expect(audit.events).toHaveLength(2);
  });

  it('routes ESCALATE → status PENDING, assigned to batch, priority CRITICAL', async () => {
    const decisionRepo = mockDecisionRepo();
    const audit = mockAuditWriter();
    const router = createDecisionRouter({
      classifier: mockClassifier({ action: 'ESCALATE', priority: 'CRITICAL', riskLevel: 'HIGH' }),
      decisionRepo,
      batchManager: mockBatchManager(),
      auditWriter: audit,
    });

    const result = await router.route({
      toolName: 'create_purchase_order',
      args: { financialExposure: 8000 },
      agentId: 'agent-1',
      orgId: 'org-1',
      correlationId: 'corr-3',
    });

    expect(result.action).toBe('ESCALATE');
    expect(result.status).toBe('PENDING');
    expect(result.priority).toBe('CRITICAL');
    expect(decisionRepo.created[0]!.batchId).toBe('batch-1');
  });

  it('routes BLOCK → status BLOCKED, no batch, resolvedAt set', async () => {
    const decisionRepo = mockDecisionRepo();
    const audit = mockAuditWriter();
    const router = createDecisionRouter({
      classifier: mockClassifier({ action: 'BLOCK' }),
      decisionRepo,
      batchManager: mockBatchManager(),
      auditWriter: audit,
    });

    const result = await router.route({
      toolName: 'dangerous_tool',
      args: {},
      agentId: 'agent-1',
      orgId: 'org-1',
      correlationId: 'corr-4',
    });

    expect(result.action).toBe('BLOCK');
    expect(result.status).toBe('BLOCKED');
    expect(decisionRepo.created[0]!.batchId).toBeNull();
    expect(decisionRepo.created[0]!.resolvedAt).not.toBeNull();
    expect(audit.events).toHaveLength(1);
  });
});
