import { describe, it, expect } from 'vitest';
import {
  runWithContext,
  getRequestContext,
  type RequestContextData,
} from '../../packages/proxy/src/context/request-context.js';

describe('RequestContext', () => {
  it('stores and retrieves agent context within async scope', async () => {
    const ctx: RequestContextData = {
      agentId: 'agent-1',
      orgId: 'org-1',
      correlationId: 'corr-1',
    };

    await runWithContext(ctx, async () => {
      const retrieved = getRequestContext();
      expect(retrieved).toEqual(ctx);
    });
  });

  it('returns undefined outside of context scope', () => {
    const retrieved = getRequestContext();
    expect(retrieved).toBeUndefined();
  });

  it('isolates contexts between concurrent async operations', async () => {
    const ctx1: RequestContextData = { agentId: 'a1', orgId: 'o1', correlationId: 'c1' };
    const ctx2: RequestContextData = { agentId: 'a2', orgId: 'o2', correlationId: 'c2' };

    await Promise.all([
      runWithContext(ctx1, async () => {
        await new Promise((r) => setTimeout(r, 10));
        expect(getRequestContext()?.agentId).toBe('a1');
      }),
      runWithContext(ctx2, async () => {
        await new Promise((r) => setTimeout(r, 5));
        expect(getRequestContext()?.agentId).toBe('a2');
      }),
    ]);
  });
});
