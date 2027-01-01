import { hashApiKey, logger } from '@resonance-proxy/shared';
import type { AgentRepository, AgentRecord } from '../repositories/types.js';

export interface AgentAuthenticator {
  authenticate(rawKey: string): Promise<AgentRecord | null>;
  extractKeyFromHeader(authHeader: string | undefined): string | null;
}

export function createAgentAuthenticator(
  repo: AgentRepository,
  hmacSecret: string,
): AgentAuthenticator {
  return {
    async authenticate(rawKey: string): Promise<AgentRecord | null> {
      if (!rawKey || rawKey.length < 4) {
        return null;
      }

      const candidateHash = hashApiKey(rawKey, hmacSecret);
      const agent = await repo.findByApiKeyHash(candidateHash);

      if (!agent) {
        logger.debug('Agent authentication failed: key not found');
        return null;
      }

      if (!agent.isActive) {
        logger.warn({ agentId: agent.id }, 'Agent authentication failed: agent is inactive');
        return null;
      }

      return agent;
    },

    extractKeyFromHeader(authHeader: string | undefined): string | null {
      if (!authHeader) return null;

      if (authHeader.startsWith('Bearer ')) {
        return authHeader.slice(7).trim() || null;
      }

      return authHeader.trim() || null;
    },
  };
}
