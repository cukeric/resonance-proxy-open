import type { PrismaClient } from '@prisma/client';
import type {
  AgentRepository,
  AgentRecord,
  DecisionRepository,
  DecisionRecord,
  CreateDecisionInput,
  BatchRepository,
  BatchRecord,
  CreateBatchInput,
  AuditRepository,
  CreateAuditInput,
} from './types.js';

export function createPrismaAgentRepo(db: PrismaClient): AgentRepository {
  return {
    async findByApiKeyHash(hash: string): Promise<AgentRecord | null> {
      const agent = await db.agent.findUnique({
        where: { apiKeyHash: hash },
        select: {
          id: true,
          name: true,
          agentType: true,
          apiKeyHash: true,
          orgId: true,
          isActive: true,
        },
      });
      return agent;
    },
  };
}

export function createPrismaDecisionRepo(db: PrismaClient): DecisionRepository {
  return {
    async create(data: CreateDecisionInput): Promise<DecisionRecord> {
      const decision = await db.decision.create({
        data,
        select: {
          id: true,
          correlationId: true,
          status: true,
          action: true,
          batchId: true,
        },
      });
      return decision;
    },
    async findById(id: string): Promise<DecisionRecord | null> {
      const decision = await db.decision.findUnique({
        where: { id },
        select: {
          id: true,
          correlationId: true,
          status: true,
          action: true,
          batchId: true,
        },
      });
      return decision;
    },
  };
}

export function createPrismaBatchRepo(db: PrismaClient): BatchRepository {
  return {
    async findOpenBatch(
      orgId: string,
      domain: string | null,
      now: Date,
    ): Promise<BatchRecord | null> {
      const batch = await db.batch.findFirst({
        where: {
          orgId,
          domain,
          status: 'OPEN',
          windowEnd: { gt: now },
        },
        select: {
          id: true,
          orgId: true,
          windowStart: true,
          windowEnd: true,
          domain: true,
          status: true,
        },
      });
      return batch;
    },
    async create(data: CreateBatchInput): Promise<BatchRecord> {
      const batch = await db.batch.create({
        data,
        select: {
          id: true,
          orgId: true,
          windowStart: true,
          windowEnd: true,
          domain: true,
          status: true,
        },
      });
      return batch;
    },
    async findOrCreate(
      orgId: string,
      domain: string | null,
      now: Date,
      windowEnd: Date,
    ): Promise<BatchRecord> {
      // Serializable transaction prevents TOCTOU race — concurrent requests
      // cannot both create a batch for the same org + domain window
      return db.$transaction(
        async (tx) => {
          const existing = await tx.batch.findFirst({
            where: { orgId, domain, status: 'OPEN', windowEnd: { gt: now } },
            select: { id: true, orgId: true, windowStart: true, windowEnd: true, domain: true, status: true },
          });
          if (existing) return existing;
          return tx.batch.create({
            data: { orgId, windowStart: now, windowEnd, domain },
            select: { id: true, orgId: true, windowStart: true, windowEnd: true, domain: true, status: true },
          });
        },
        { isolationLevel: 'Serializable' },
      );
    },
  };
}

export function createPrismaAuditRepo(db: PrismaClient): AuditRepository {
  return {
    async create(data: CreateAuditInput): Promise<void> {
      await db.auditLog.create({ data });
    },
  };
}
