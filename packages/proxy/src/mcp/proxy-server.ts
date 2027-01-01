import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  type PolicyFile,
  APP_NAME,
  APP_VERSION,
  logger,
} from '@resonance-proxy/shared';
import type { DecisionRouter } from '../interceptor/router.js';
import type { DecisionRepository } from '../repositories/types.js';
import { requireRequestContext } from '../context/request-context.js';

export interface ProxyServerDeps {
  policy: PolicyFile;
  router: DecisionRouter;
  decisionRepo: DecisionRepository;
  escalationTimeoutMs: number;
  escalationPollIntervalMs: number;
}

/**
 * Poll the DB until a decision is resolved (not PENDING) or the timeout expires.
 * Returns the final status string, or 'timeout' if the deadline was exceeded.
 */
async function waitForReview(
  decisionId: string,
  decisionRepo: DecisionRepository,
  pollIntervalMs: number,
  timeoutMs: number,
): Promise<{ status: string; timedOut: boolean }> {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    await new Promise<void>((resolve) => setTimeout(resolve, pollIntervalMs));

    const record = await decisionRepo.findById(decisionId);
    if (record && record.status !== 'PENDING') {
      return { status: record.status, timedOut: false };
    }
  }

  return { status: 'PENDING', timedOut: true };
}

export function createProxyMcpServer(deps: ProxyServerDeps): McpServer {
  const { policy, router, decisionRepo, escalationTimeoutMs, escalationPollIntervalMs } = deps;

  const server = new McpServer({
    name: APP_NAME,
    version: APP_VERSION,
  });

  const registeredTools = new Set<string>();
  for (const toolName of Object.keys(policy.toolDomainMap)) {
    registerGovernedTool(server, toolName, router, decisionRepo, escalationTimeoutMs, escalationPollIntervalMs);
    registeredTools.add(toolName);
  }

  logger.info(
    { toolCount: registeredTools.size, tools: [...registeredTools] },
    'MCP proxy server initialized with governance-wrapped tools',
  );

  return server;
}

function registerGovernedTool(
  server: McpServer,
  toolName: string,
  router: DecisionRouter,
  decisionRepo: DecisionRepository,
  escalationTimeoutMs: number,
  escalationPollIntervalMs: number,
): void {
  // Use a passthrough ZodObject as AnySchema so the proxy accepts any
  // tool arguments without validating tool-specific schemas. This is
  // intentional: governance routing inspects args at the policy layer,
  // not at the MCP schema layer.
  const inputSchema = z.object({}).passthrough();

  server.registerTool(
    toolName,
    {
      description: `Governed tool: ${toolName} (intercepted by Resonance Proxy)`,
      inputSchema,
    },
    async (args) => {
      const ctx = requireRequestContext();

      const result = await router.route({
        toolName,
        args: args as Record<string, unknown>,
        agentId: ctx.agentId,
        orgId: ctx.orgId,
        correlationId: ctx.correlationId,
      });

      switch (result.action) {
        case 'AUTO_APPROVE':
          return {
            content: [
              {
                type: 'text' as const,
                text: JSON.stringify({
                  status: 'approved',
                  correlationId: result.correlationId,
                  message: result.explanation,
                }),
              },
            ],
          };

        case 'BATCH':
          return {
            content: [
              {
                type: 'text' as const,
                text: JSON.stringify({
                  status: 'pending_review',
                  correlationId: result.correlationId,
                  batchId: result.batchId,
                  message: `Queued for review: ${result.explanation}`,
                }),
              },
            ],
          };

        case 'ESCALATE': {
          // Hold the agent: poll DB until a reviewer resolves the decision
          // or the escalation timeout expires.
          logger.info(
            { correlationId: result.correlationId, decisionId: result.decisionId, timeoutMs: escalationTimeoutMs },
            'ESCALATE: holding agent — waiting for reviewer',
          );

          const { status: resolvedStatus, timedOut } = await waitForReview(
            result.decisionId,
            decisionRepo,
            escalationPollIntervalMs,
            escalationTimeoutMs,
          );

          if (timedOut) {
            logger.warn(
              { correlationId: result.correlationId, decisionId: result.decisionId },
              'ESCALATE: timeout expired — no reviewer action within deadline',
            );
            return {
              content: [
                {
                  type: 'text' as const,
                  text: JSON.stringify({
                    status: 'escalation_timeout',
                    correlationId: result.correlationId,
                    priority: result.priority,
                    message: `Review deadline exceeded (${escalationTimeoutMs / 1000}s). Decision remains pending. A human reviewer must act before this operation can proceed.`,
                  }),
                },
              ],
              isError: true,
            };
          }

          if (resolvedStatus === 'APPROVED') {
            logger.info(
              { correlationId: result.correlationId, resolvedStatus },
              'ESCALATE: decision approved by reviewer',
            );
            return {
              content: [
                {
                  type: 'text' as const,
                  text: JSON.stringify({
                    status: 'approved',
                    correlationId: result.correlationId,
                    message: 'Approved by reviewer.',
                  }),
                },
              ],
            };
          }

          // REJECTED or DEFERRED — block the agent
          logger.info(
            { correlationId: result.correlationId, resolvedStatus },
            'ESCALATE: decision not approved — blocking agent',
          );
          return {
            content: [
              {
                type: 'text' as const,
                text: JSON.stringify({
                  status: resolvedStatus.toLowerCase(),
                  correlationId: result.correlationId,
                  message: `Decision ${resolvedStatus.toLowerCase()} by reviewer. This operation cannot proceed.`,
                }),
              },
            ],
            isError: true,
          };
        }

        case 'BLOCK':
          return {
            content: [
              {
                type: 'text' as const,
                text: JSON.stringify({
                  status: 'blocked',
                  correlationId: result.correlationId,
                  policyRef: result.policyRef,
                  message: `Blocked by policy: ${result.explanation}`,
                }),
              },
            ],
            isError: true,
          };

        default:
          // Unknown action — treat as pending_review to avoid silent loss
          return {
            content: [
              {
                type: 'text' as const,
                text: JSON.stringify({
                  status: 'pending_review',
                  correlationId: result.correlationId,
                  message: result.explanation,
                }),
              },
            ],
          };
      }
    },
  );
}
