import { describe, it, expect } from 'vitest';
import { createAgentAuthenticator } from '../../packages/proxy/src/auth/agent-auth.js';
import type { AgentRepository, AgentRecord } from '../../packages/proxy/src/repositories/types.js';

const TEST_SECRET = 'test-hmac-secret-key';

function mockAgentRepo(agents: AgentRecord[]): AgentRepository {
  return {
    async findByApiKeyHash(hash: string): Promise<AgentRecord | null> {
      return agents.find((a) => a.apiKeyHash === hash) ?? null;
    },
  };
}

describe('AgentAuthenticator', () => {
  it('returns agent when valid API key is provided', async () => {
    const { hashApiKey } = await import('@resonance-proxy/shared');
    const rawKey = 'rp_abc123def456';
    const hash = hashApiKey(rawKey, TEST_SECRET);

    const repo = mockAgentRepo([
      {
        id: 'agent-1',
        name: 'ProcBot',
        agentType: 'procurement',
        apiKeyHash: hash,
        orgId: 'org-1',
        isActive: true,
      },
    ]);
    const auth = createAgentAuthenticator(repo, TEST_SECRET);

    const result = await auth.authenticate(rawKey);
    expect(result).not.toBeNull();
    expect(result!.id).toBe('agent-1');
    expect(result!.orgId).toBe('org-1');
  });

  it('returns null when API key is not found', async () => {
    const repo = mockAgentRepo([]);
    const auth = createAgentAuthenticator(repo, TEST_SECRET);

    const result = await auth.authenticate('rp_nonexistent');
    expect(result).toBeNull();
  });

  it('returns null when agent is inactive', async () => {
    const { hashApiKey } = await import('@resonance-proxy/shared');
    const rawKey = 'rp_inactive123';
    const hash = hashApiKey(rawKey, TEST_SECRET);

    const repo = mockAgentRepo([
      {
        id: 'agent-2',
        name: 'DeactivatedBot',
        agentType: 'finance',
        apiKeyHash: hash,
        orgId: 'org-1',
        isActive: false,
      },
    ]);
    const auth = createAgentAuthenticator(repo, TEST_SECRET);

    const result = await auth.authenticate(rawKey);
    expect(result).toBeNull();
  });

  it('returns null when empty key is provided', async () => {
    const repo = mockAgentRepo([]);
    const auth = createAgentAuthenticator(repo, TEST_SECRET);

    const result = await auth.authenticate('');
    expect(result).toBeNull();
  });
});
