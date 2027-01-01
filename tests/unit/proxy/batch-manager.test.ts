import { describe, it, expect } from 'vitest';
import { createBatchManager } from '../../packages/proxy/src/batch/manager.js';
import type { BatchRepository, BatchRecord, CreateBatchInput } from '../../packages/proxy/src/repositories/types.js';

function mockBatchRepo(existing: BatchRecord[] = []): BatchRepository {
  const created: BatchRecord[] = [];
  return {
    async findOpenBatch(orgId, domain, now): Promise<BatchRecord | null> {
      return (
        existing.find(
          (b) => b.orgId === orgId && b.domain === domain && b.status === 'OPEN' && b.windowEnd > now,
        ) ?? null
      );
    },
    async create(data: CreateBatchInput): Promise<BatchRecord> {
      const record: BatchRecord = {
        id: `batch-${created.length + 1}`,
        ...data,
        status: 'OPEN',
      };
      created.push(record);
      return record;
    },
    async findOrCreate(orgId, domain, now, windowEnd): Promise<BatchRecord> {
      const found = existing.find(
        (b) => b.orgId === orgId && b.domain === domain && b.status === 'OPEN' && b.windowEnd > now,
      );
      if (found) return found;
      const record: BatchRecord = {
        id: `batch-${created.length + 1}`,
        orgId,
        windowStart: now,
        windowEnd,
        domain,
        status: 'OPEN',
      };
      created.push(record);
      return record;
    },
  };
}

describe('BatchManager', () => {
  it('returns existing open batch when one exists', async () => {
    const now = new Date('2026-03-23T10:00:00Z');
    const existingBatch: BatchRecord = {
      id: 'batch-existing',
      orgId: 'org-1',
      windowStart: new Date('2026-03-23T09:00:00Z'),
      windowEnd: new Date('2026-03-23T10:30:00Z'),
      domain: 'procurement',
      status: 'OPEN',
    };
    const repo = mockBatchRepo([existingBatch]);
    const manager = createBatchManager(repo, 60);

    const batch = await manager.findOrCreateBatch('org-1', 'procurement', now);

    expect(batch.id).toBe('batch-existing');
  });

  it('creates new batch when none exists', async () => {
    const now = new Date('2026-03-23T10:00:00Z');
    const repo = mockBatchRepo([]);
    const manager = createBatchManager(repo, 60);

    const batch = await manager.findOrCreateBatch('org-1', 'procurement', now);

    expect(batch.id).toBe('batch-1');
    expect(batch.orgId).toBe('org-1');
    expect(batch.domain).toBe('procurement');
    expect(batch.windowStart).toEqual(now);
    expect(batch.windowEnd.getTime()).toBe(now.getTime() + 60 * 60 * 1000);
  });

  it('creates new batch when existing batch window has expired', async () => {
    const now = new Date('2026-03-23T12:00:00Z');
    const expiredBatch: BatchRecord = {
      id: 'batch-old',
      orgId: 'org-1',
      windowStart: new Date('2026-03-23T09:00:00Z'),
      windowEnd: new Date('2026-03-23T10:00:00Z'),
      domain: 'procurement',
      status: 'OPEN',
    };
    const repo = mockBatchRepo([expiredBatch]);
    const manager = createBatchManager(repo, 60);

    const batch = await manager.findOrCreateBatch('org-1', 'procurement', now);

    expect(batch.id).toBe('batch-1');
  });

  it('uses null domain for domain-agnostic batches', async () => {
    const now = new Date('2026-03-23T10:00:00Z');
    const repo = mockBatchRepo([]);
    const manager = createBatchManager(repo, 30);

    const batch = await manager.findOrCreateBatch('org-1', null, now);

    expect(batch.domain).toBeNull();
    expect(batch.windowEnd.getTime()).toBe(now.getTime() + 30 * 60 * 1000);
  });
});
