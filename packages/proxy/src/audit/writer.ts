import type { AuditRepository } from '../repositories/types.js';
import { logger } from '@resonance-proxy/shared';

export interface DecisionCreatedEvent {
  correlationId: string;
  agentId: string;
  toolName: string;
  action: string;
  policyRef: string;
}

export interface AgentAuthenticatedEvent {
  agentId: string;
  agentName: string;
}

export interface BatchAssignedEvent {
  correlationId: string;
  batchId: string;
  decisionId: string;
}

export interface AuditWriter {
  decisionCreated(event: DecisionCreatedEvent): Promise<void>;
  agentAuthenticated(event: AgentAuthenticatedEvent): Promise<void>;
  batchAssigned(event: BatchAssignedEvent): Promise<void>;
}

export function createAuditWriter(repo: AuditRepository): AuditWriter {
  async function safeWrite(
    correlationId: string | null,
    eventType: string,
    actor: string,
    details: Record<string, unknown>,
  ): Promise<void> {
    try {
      await repo.create({
        correlationId,
        eventType,
        actor,
        details: JSON.stringify(details),
      });
    } catch (err) {
      logger.error({ err, eventType, correlationId }, 'Failed to write audit log entry');
    }
  }

  return {
    async decisionCreated(event: DecisionCreatedEvent): Promise<void> {
      await safeWrite(event.correlationId, 'decision.created', event.agentId, {
        toolName: event.toolName,
        action: event.action,
        policyRef: event.policyRef,
      });
    },

    async agentAuthenticated(event: AgentAuthenticatedEvent): Promise<void> {
      await safeWrite(null, 'agent.authenticated', event.agentId, {
        agentName: event.agentName,
      });
    },

    async batchAssigned(event: BatchAssignedEvent): Promise<void> {
      await safeWrite(event.correlationId, 'batch.assigned', 'system', {
        batchId: event.batchId,
        decisionId: event.decisionId,
      });
    },
  };
}
