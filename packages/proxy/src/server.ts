/**
 * Resonance Proxy — MCP Intercepting Proxy Server
 *
 * Entry point: wires all components together and starts the HTTP server.
 * Handles Streamable HTTP MCP transport, agent authentication, session
 * lifecycle, and request context propagation.
 */

import { randomUUID } from 'node:crypto';
import express from 'express';
import type { Request, Response } from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {
  logger,
  validateEnv,
  loadPolicyFile,
  prisma,
  APP_NAME,
  APP_VERSION,
} from '@resonance-proxy/shared';
import { createAgentAuthenticator } from './auth/agent-auth.js';
import { createClassifier } from './interceptor/classifier.js';
import { createDecisionRouter } from './interceptor/router.js';
import { createBatchManager } from './batch/manager.js';
import { createAuditWriter } from './audit/writer.js';
import { createProxyMcpServer } from './mcp/proxy-server.js';
import {
  createPrismaAgentRepo,
  createPrismaDecisionRepo,
  createPrismaBatchRepo,
  createPrismaAuditRepo,
} from './repositories/prisma.js';
import { runWithContext } from './context/request-context.js';
import { healthHandler } from './health/health.js';

const MAX_SESSIONS = 1000;
const SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutes
const SESSION_REAPER_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

async function main(): Promise<void> {
  // --- 1. Validate environment — must be first; throws on misconfiguration ---
  const env = validateEnv();

  // --- 2. Load governance policy from disk ---
  const policy = loadPolicyFile(env.POLICY_PATH);
  logger.info(
    { policyPath: env.POLICY_PATH, org: policy.organization },
    'Governance policy loaded',
  );

  // --- 3. Build repositories ---
  const agentRepo = createPrismaAgentRepo(prisma);
  const decisionRepo = createPrismaDecisionRepo(prisma);
  const batchRepo = createPrismaBatchRepo(prisma);
  const auditRepo = createPrismaAuditRepo(prisma);

  // --- 4. Build domain services ---
  const authenticator = createAgentAuthenticator(agentRepo, env.API_KEY_SECRET);
  const classifier = createClassifier(policy);
  const batchManager = createBatchManager(batchRepo, policy.defaults.batchIntervalMinutes);
  const auditWriter = createAuditWriter(auditRepo);
  const router = createDecisionRouter({ classifier, decisionRepo, batchManager, auditWriter });

  // --- 5. Build the MCP proxy server (registers governed tools) ---
  const mcpServer = createProxyMcpServer({
    policy,
    router,
    decisionRepo,
    escalationTimeoutMs: env.PROXY_ESCALATION_TIMEOUT_MS,
    escalationPollIntervalMs: env.PROXY_ESCALATION_POLL_INTERVAL_MS,
  });

  // --- 6. Session registry: sessionId → transport + metadata ---
  interface SessionEntry {
    transport: StreamableHTTPServerTransport;
    agentId: string;
    createdAt: number;
  }
  const sessions = new Map<string, SessionEntry>();

  // Session reaper — evicts expired sessions every 5 minutes
  const reaperInterval = setInterval(() => {
    const now = Date.now();
    for (const [id, entry] of sessions) {
      if (now - entry.createdAt > SESSION_TTL_MS) {
        entry.transport.close?.();
        sessions.delete(id);
        logger.info({ sessionId: id }, 'Reaped expired MCP session');
      }
    }
  }, SESSION_REAPER_INTERVAL_MS);
  reaperInterval.unref(); // Don't keep the process alive for the reaper

  // --- 7. Express HTTP server ---
  const app = express();

  // Security headers
  app.use(helmet());

  // Body size limit — prevent oversized payloads
  app.use(express.json({ limit: '1mb' }));

  // Pre-auth rate limiting — per IP
  app.use(
    '/mcp',
    rateLimit({
      windowMs: 60_000,
      max: 100,
      standardHeaders: true,
      legacyHeaders: false,
      message: { jsonrpc: '2.0', error: { code: -32001, message: 'Rate limit exceeded' }, id: null },
    }),
  );

  // Health check — no auth required
  app.get('/health', healthHandler);

  // MCP POST — new sessions and subsequent requests for existing sessions
  app.post('/mcp', async (req: Request, res: Response): Promise<void> => {
    try {
      // Authenticate the agent by API key header
      const rawKey = authenticator.extractKeyFromHeader(
        req.headers['x-agent-key'] as string | undefined,
      );
      if (!rawKey) {
        res.status(401).json({
          jsonrpc: '2.0',
          error: { code: -32001, message: 'Missing X-Agent-Key header' },
          id: null,
        });
        return;
      }

      const agent = await authenticator.authenticate(rawKey);
      if (!agent) {
        res.status(401).json({
          jsonrpc: '2.0',
          error: { code: -32001, message: 'Invalid or inactive API key' },
          id: null,
        });
        return;
      }

      // Route to an existing session if the client supplies a session ID
      const sessionId = req.headers['mcp-session-id'] as string | undefined;
      if (sessionId !== undefined && sessions.has(sessionId)) {
        const entry = sessions.get(sessionId)!;
        await runWithContext(
          { agentId: agent.id, orgId: agent.orgId, correlationId: randomUUID() },
          () => entry.transport.handleRequest(req, res, req.body),
        );
        return;
      }

      // Enforce max sessions to prevent unbounded memory growth
      if (sessions.size >= MAX_SESSIONS) {
        res.status(503).json({
          jsonrpc: '2.0',
          error: { code: -32000, message: 'Server at session capacity' },
          id: null,
        });
        return;
      }

      // Create a new transport for this session
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => randomUUID(),
        onsessioninitialized: (id: string): void => {
          sessions.set(id, { transport, agentId: agent.id, createdAt: Date.now() });
          logger.info({ sessionId: id, agentId: agent.id }, 'MCP session initialized');
        },
      });

      // Clean up the registry when the transport closes
      transport.onclose = (): void => {
        const id = transport.sessionId;
        if (id !== undefined) {
          sessions.delete(id);
          logger.info({ sessionId: id }, 'MCP session closed');
        }
      };

      // Connect the MCP server to this transport (registers message handlers)
      await mcpServer.connect(transport);

      // Emit authentication audit event for new sessions
      await auditWriter.agentAuthenticated({ agentId: agent.id, agentName: agent.name });

      // Handle the initial request inside the request context
      await runWithContext(
        { agentId: agent.id, orgId: agent.orgId, correlationId: randomUUID() },
        () => transport.handleRequest(req, res, req.body),
      );
    } catch (err) {
      logger.error({ err }, 'Unhandled error in POST /mcp');
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: '2.0',
          error: { code: -32603, message: 'Internal server error' },
          id: null,
        });
      }
    }
  });

  // MCP GET — SSE streaming for an existing session (requires auth)
  app.get('/mcp', async (req: Request, res: Response): Promise<void> => {
    // Require API key on SSE connections (defense-in-depth)
    const rawKey = authenticator.extractKeyFromHeader(
      req.headers['x-agent-key'] as string | undefined,
    );
    if (!rawKey) {
      res.status(401).json({
        jsonrpc: '2.0',
        error: { code: -32001, message: 'Missing X-Agent-Key header' },
        id: null,
      });
      return;
    }

    const sessionId = req.headers['mcp-session-id'] as string | undefined;
    if (sessionId === undefined || !sessions.has(sessionId)) {
      res.status(400).json({
        jsonrpc: '2.0',
        error: { code: -32000, message: 'Invalid or missing MCP session ID' },
        id: null,
      });
      return;
    }
    const entry = sessions.get(sessionId)!;
    try {
      await entry.transport.handleRequest(req, res);
    } catch (err) {
      logger.error({ err, sessionId }, 'Error in GET /mcp SSE stream');
      if (!res.headersSent) {
        res.status(500).end();
      }
    }
  });

  // MCP DELETE — explicit session termination
  app.delete('/mcp', async (req: Request, res: Response): Promise<void> => {
    const sessionId = req.headers['mcp-session-id'] as string | undefined;
    if (sessionId === undefined || !sessions.has(sessionId)) {
      res.status(400).json({
        jsonrpc: '2.0',
        error: { code: -32000, message: 'Invalid or missing MCP session ID' },
        id: null,
      });
      return;
    }
    const entry = sessions.get(sessionId)!;
    entry.transport.close?.();
    sessions.delete(sessionId);
    logger.info({ sessionId }, 'MCP session terminated by client');
    res.status(200).json({ status: 'closed' });
  });

  // --- 8. Start listening ---
  const port = env.PROXY_PORT;
  const httpServer = app.listen(port, '0.0.0.0', () => {
    logger.info(
      { port, app: APP_NAME, version: APP_VERSION },
      `${APP_NAME} v${APP_VERSION} listening on :${port}`,
    );
  });

  // --- 9. Graceful shutdown ---
  async function shutdown(signal: string): Promise<void> {
    logger.info({ signal }, 'Shutting down gracefully');
    clearInterval(reaperInterval);
    httpServer.close();
    for (const [id, entry] of sessions) {
      entry.transport.close?.();
      sessions.delete(id);
    }
    await prisma.$disconnect();
    process.exit(0);
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err: unknown) => {
  logger.fatal({ err }, 'Fatal error — proxy server failed to start');
  process.exit(1);
});
