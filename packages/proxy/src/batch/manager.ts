import type { BatchRepository, BatchRecord } from '../repositories/types.js';

export interface BatchManager {
  findOrCreateBatch(
    orgId: string,
    domain: string | null,
    now?: Date,
  ): Promise<BatchRecord>;
}

export function createBatchManager(
  repo: BatchRepository,
  batchIntervalMinutes: number,
): BatchManager {
  return {
    async findOrCreateBatch(
      orgId: string,
      domain: string | null,
      now: Date = new Date(),
    ): Promise<BatchRecord> {
      const windowEnd = new Date(now.getTime() + batchIntervalMinutes * 60 * 1000);
      return repo.findOrCreate(orgId, domain, now, windowEnd);
    },
  };
}
