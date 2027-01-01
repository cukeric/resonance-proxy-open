import { AsyncLocalStorage } from 'node:async_hooks';

export interface RequestContextData {
  agentId: string;
  orgId: string;
  correlationId: string;
}

export const requestContext = new AsyncLocalStorage<RequestContextData>();

export function runWithContext<T>(
  ctx: RequestContextData,
  fn: () => T | Promise<T>,
): T | Promise<T> {
  return requestContext.run(ctx, fn);
}

export function getRequestContext(): RequestContextData | undefined {
  return requestContext.getStore();
}

export function requireRequestContext(): RequestContextData {
  const ctx = requestContext.getStore();
  if (!ctx) {
    throw new Error('Request context not available — called outside of request scope');
  }
  return ctx;
}
