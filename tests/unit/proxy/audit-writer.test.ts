import { describe, it, expect } from 'vitest';
import { createAuditWriter } from '../../packages/proxy/src/audit/writer.js';
import type { AuditRepository } from '../../packages/proxy/src/repositories/types.js';

function mockAuditRepo(): AuditRepository & { calls: Array<Record<string, unknown>> } {
  const calls: Array<Record<string, unknown>> = [];
  return {
    calls,
    async create(data): Promise<void> {
      calls.push(data);
    },
  };
}

describe('AuditWriter', () => {
  it('writes decision.created event with correct structure', async () => {
    const repo = mockAuditRepo();
    const writer = createAuditWriter(repo);

    await writer.decisionCreated({
      correlationId: 'corr-1',
      agentId: 'agent-1',
      toolName: 'create_purchase_order',
      action: 'ESCALATE',
      policyRef: 'procurement.high-value-purchase',
    });

    expect(repo.calls).toHaveLength(1);
    expect(repo.calls[0]).toMatchObject({
      correlationId: 'corr-1',
      eventType: 'decision.created',
      actor: 'agent-1',
    });
    const details = JSON.parse(repo.calls[0]!.details as string);
    expect(details.toolName).toBe('create_purchase_order');
    expect(details.action).toBe('ESCALATE');
    expect(details.policyRef).toBe('procurement.high-value-purchase');
  });

  it('writes agent.authenticated event', async () => {
    const repo = mockAuditRepo();
    const writer = createAuditWriter(repo);

    await writer.agentAuthenticated({ agentId: 'agent-1', agentName: 'ProcBot' });

    expect(repo.calls).toHaveLength(1);
    expect(repo.calls[0]).toMatchObject({
      eventType: 'agent.authenticated',
      actor: 'agent-1',
    });
  });

  it('writes batch.assigned event', async () => {
    const repo = mockAuditRepo();
    const writer = createAuditWriter(repo);

    await writer.batchAssigned({
      correlationId: 'corr-1',
      batchId: 'batch-1',
      decisionId: 'dec-1',
    });

    expect(repo.calls).toHaveLength(1);
    expect(repo.calls[0]).toMatchObject({
      correlationId: 'corr-1',
      eventType: 'batch.assigned',
      actor: 'system',
    });
  });
});
