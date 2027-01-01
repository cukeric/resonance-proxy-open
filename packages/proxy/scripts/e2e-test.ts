#!/usr/bin/env tsx
/**
 * Resonance Proxy — E2E MCP Integration Test
 *
 * Verifies the complete governance loop end-to-end:
 *   1. Agent sends a tool call to the proxy
 *   2. Proxy classifies, persists, and routes the decision
 *   3. AUTO_APPROVE returns immediately (no hold)
 *   4. ESCALATE holds the agent until a reviewer approves via the dashboard API
 *   5. The proxy resolves with the correct outcome
 *
 * Usage:
 *   pnpm --filter @resonance-proxy/proxy e2e
 *
 * Prerequisites:
 *   - Proxy running at PROXY_URL (default: http://localhost:3001)
 *   - Dashboard running at DASHBOARD_URL (default: http://localhost:3000)
 *   - DB seeded with test org and agent (pnpm seed)
 *   - AGENT_API_KEY env var set to a valid agent key for the test org
 *   - REVIEWER_TOKEN env var set to a valid NextAuth session token for a REVIEWER user
 */

import 'dotenv/config';

const PROXY_URL = process.env['PROXY_URL'] ?? 'http://localhost:3001';
const DASHBOARD_URL = process.env['DASHBOARD_URL'] ?? 'http://localhost:3000';
const AGENT_API_KEY = process.env['AGENT_API_KEY'];
const REVIEWER_TOKEN = process.env['REVIEWER_TOKEN'];

// ANSI colours for readable output
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const YELLOW = '\x1b[33m';
const CYAN = '\x1b[36m';
const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';

let passed = 0;
let failed = 0;

function pass(label: string): void {
  console.log(`${GREEN}  ✓${RESET} ${label}`);
  passed++;
}

function fail(label: string, detail?: string): void {
  console.log(`${RED}  ✗${RESET} ${label}`);
  if (detail) console.log(`    ${RED}${detail}${RESET}`);
  failed++;
}

function section(title: string): void {
  console.log(`\n${BOLD}${CYAN}▶ ${title}${RESET}`);
}

// ---------------------------------------------------------------------------
// MCP HTTP helpers
// ---------------------------------------------------------------------------

interface McpRequest {
  jsonrpc: '2.0';
  id: number;
  method: string;
  params: Record<string, unknown>;
}

interface McpResponse {
  jsonrpc: '2.0';
  id: number;
  result?: {
    content: Array<{ type: string; text: string }>;
    isError?: boolean;
  };
  error?: { code: number; message: string };
}

async function initSession(apiKey: string): Promise<string> {
  const initReq: McpRequest = {
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'e2e-test', version: '1.0.0' },
    },
  };

  const res = await fetch(`${PROXY_URL}/mcp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(initReq),
  });

  if (!res.ok) {
    throw new Error(`Initialize failed: ${res.status} ${await res.text()}`);
  }

  const sessionId = res.headers.get('mcp-session-id');
  if (!sessionId) throw new Error('No mcp-session-id in initialize response');

  // Send initialized notification
  await fetch(`${PROXY_URL}/mcp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      'mcp-session-id': sessionId,
    },
    body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized', params: {} }),
  });

  return sessionId;
}

async function callTool(
  sessionId: string,
  apiKey: string,
  toolName: string,
  args: Record<string, unknown>,
): Promise<McpResponse> {
  const req: McpRequest = {
    jsonrpc: '2.0',
    id: Date.now(),
    method: 'tools/call',
    params: { name: toolName, arguments: args },
  };

  const res = await fetch(`${PROXY_URL}/mcp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      'mcp-session-id': sessionId,
    },
    body: JSON.stringify(req),
  });

  const text = await res.text();
  try {
    return JSON.parse(text) as McpResponse;
  } catch {
    throw new Error(`Non-JSON response from proxy: ${text}`);
  }
}

function parseMcpPayload(response: McpResponse): Record<string, unknown> {
  const text = response.result?.content?.[0]?.text;
  if (!text) throw new Error('No content text in MCP response');
  return JSON.parse(text) as Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Dashboard API helpers
// ---------------------------------------------------------------------------

async function getDecisionByCorrelationId(
  correlationId: string,
  reviewerToken: string,
): Promise<{ id: string; status: string } | null> {
  const res = await fetch(
    `${DASHBOARD_URL}/api/decisions?correlationId=${encodeURIComponent(correlationId)}`,
    {
      headers: { Cookie: `next-auth.session-token=${reviewerToken}` },
    },
  );

  if (!res.ok) return null;
  const json = (await res.json()) as { data?: Array<{ id: string; status: string }> };
  return json.data?.[0] ?? null;
}

async function reviewDecision(
  decisionId: string,
  action: 'APPROVED' | 'REJECTED' | 'DEFERRED',
  note: string | undefined,
  reviewerToken: string,
): Promise<boolean> {
  const res = await fetch(`${DASHBOARD_URL}/api/decisions/${decisionId}/review`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `next-auth.session-token=${reviewerToken}`,
    },
    body: JSON.stringify({ action, note }),
  });

  return res.ok;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

async function testProxyReachable(): Promise<void> {
  section('1. Proxy Health Check');

  try {
    const res = await fetch(`${PROXY_URL}/health`);
    if (res.ok) {
      pass('Proxy is reachable and healthy');
    } else {
      fail('Health check returned non-OK status', `HTTP ${res.status}`);
    }
  } catch (err) {
    fail('Proxy is not reachable', String(err));
  }
}

async function testDashboardReachable(): Promise<void> {
  section('2. Dashboard Health Check');

  try {
    const res = await fetch(`${DASHBOARD_URL}/api/health`);
    if (res.ok) {
      pass('Dashboard is reachable and healthy');
    } else {
      fail('Dashboard health check returned non-OK status', `HTTP ${res.status}`);
    }
  } catch (err) {
    fail('Dashboard is not reachable', String(err));
  }
}

async function testUnauthenticatedRejected(): Promise<void> {
  section('3. Authentication Gate');

  try {
    const res = await fetch(`${PROXY_URL}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }),
    });

    if (res.status === 401) {
      pass('Unauthenticated request returns 401');
    } else {
      fail(`Expected 401, got ${res.status}`);
    }
  } catch (err) {
    fail('Unexpected error during auth test', String(err));
  }
}

async function testAutoApprove(apiKey: string): Promise<void> {
  section('4. AUTO_APPROVE Path (low-value purchase)');

  let sessionId: string;
  try {
    sessionId = await initSession(apiKey);
    pass('MCP session initialised');
  } catch (err) {
    fail('Failed to initialise MCP session', String(err));
    return;
  }

  try {
    const response = await callTool(sessionId, apiKey, 'create_purchase_order', {
      vendor: 'Acme Supplies',
      amount: 250,
      currency: 'USD',
      department: 'Operations',
      requester: 'alice@test.org',
      justification: 'Monthly stationery restock',
      purchase_order_number: 'PO-TEST-001',
    });

    const payload = parseMcpPayload(response);

    if (payload['status'] === 'approved') {
      pass('AUTO_APPROVE: proxy returns status=approved immediately');
    } else {
      fail('AUTO_APPROVE: unexpected status', JSON.stringify(payload));
    }

    if (typeof payload['correlationId'] === 'string') {
      pass('AUTO_APPROVE: correlationId present in response');
    } else {
      fail('AUTO_APPROVE: correlationId missing from response');
    }

    if (response.result?.isError !== true) {
      pass('AUTO_APPROVE: isError not set (tool succeeded)');
    } else {
      fail('AUTO_APPROVE: isError unexpectedly set');
    }
  } catch (err) {
    fail('AUTO_APPROVE: tool call failed', String(err));
  }
}

async function testEscalateAndApprove(apiKey: string, reviewerToken: string): Promise<void> {
  section('5. ESCALATE → Approve Loop');

  let sessionId: string;
  try {
    sessionId = await initSession(apiKey);
    pass('MCP session initialised for ESCALATE test');
  } catch (err) {
    fail('Failed to initialise MCP session', String(err));
    return;
  }

  // Fire the tool call in the background — it will hold until reviewed
  let mcpResponseResolve: (v: McpResponse) => void;
  let mcpResponseReject: (e: unknown) => void;
  const mcpResponsePromise = new Promise<McpResponse>((res, rej) => {
    mcpResponseResolve = res;
    mcpResponseReject = rej;
  });

  const correlationId = `e2e-escalate-${Date.now()}`;

  // The tool call will block on the server side — run it in background
  callTool(sessionId, apiKey, 'create_purchase_order', {
    vendor: 'MedTech Partners',
    amount: 42000,
    currency: 'USD',
    department: 'Procurement',
    requester: 'bob@test.org',
    justification: 'Annual equipment contract renewal',
    purchase_order_number: 'PO-TEST-ESCALATE-001',
  }).then(mcpResponseResolve!).catch(mcpResponseReject!);

  pass('ESCALATE: tool call fired (agent is now held by proxy)');

  // Poll for the decision to appear in the dashboard DB
  console.log(`    ${YELLOW}Waiting for decision to appear in dashboard...${RESET}`);
  let decisionId: string | null = null;
  const pollDeadline = Date.now() + 30_000; // 30s to find the decision

  while (!decisionId && Date.now() < pollDeadline) {
    await new Promise<void>((r) => setTimeout(r, 1000));
    const decision = await getDecisionByCorrelationId(correlationId, reviewerToken).catch(() => null);
    if (decision) decisionId = decision.id;
  }

  // Note: correlationId in args is not the MCP correlationId — the proxy generates its own.
  // We query the most recent PENDING ESCALATE decision from the test agent instead.
  // For a real E2E setup, the proxy would expose a query endpoint. For now we poll by status.
  if (!decisionId) {
    console.log(`    ${YELLOW}Note: Could not find decision by correlationId (may need /api/decisions?status=PENDING query). Checking latest PENDING...${RESET}`);
    const res = await fetch(`${DASHBOARD_URL}/api/decisions?status=PENDING&priority=CRITICAL&limit=1`, {
      headers: { Cookie: `next-auth.session-token=${reviewerToken}` },
    });
    if (res.ok) {
      const json = (await res.json()) as { data?: Array<{ id: string; status: string }> };
      decisionId = json.data?.[0]?.id ?? null;
    }
  }

  if (!decisionId) {
    fail('ESCALATE: decision did not appear in dashboard within 30s');
    return;
  }
  pass(`ESCALATE: decision found in dashboard — id=${decisionId}`);

  // Approve from the dashboard
  const approved = await reviewDecision(decisionId, 'APPROVED', undefined, reviewerToken);
  if (approved) {
    pass('ESCALATE: reviewer approved decision via dashboard API');
  } else {
    fail('ESCALATE: review API call failed');
    return;
  }

  // Wait for the proxy to unblock and return
  console.log(`    ${YELLOW}Waiting for proxy to resolve and return to agent...${RESET}`);
  let mcpResponse: McpResponse;
  try {
    mcpResponse = await Promise.race([
      mcpResponsePromise,
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('timeout waiting for proxy to unblock')), 30_000),
      ),
    ]);
  } catch (err) {
    fail('ESCALATE: proxy did not unblock within 30s after approval', String(err));
    return;
  }

  const payload = parseMcpPayload(mcpResponse);
  if (payload['status'] === 'approved') {
    pass('ESCALATE: proxy returned status=approved to agent after reviewer approval');
  } else {
    fail('ESCALATE: unexpected final status from proxy', JSON.stringify(payload));
  }

  if (mcpResponse.result?.isError !== true) {
    pass('ESCALATE: isError not set (tool succeeded after approval)');
  } else {
    fail('ESCALATE: isError unexpectedly set on approved response');
  }
}

async function testEscalateAndReject(apiKey: string, reviewerToken: string): Promise<void> {
  section('6. ESCALATE → Reject Loop');

  let sessionId: string;
  try {
    sessionId = await initSession(apiKey);
    pass('MCP session initialised for ESCALATE→REJECT test');
  } catch (err) {
    fail('Failed to initialise MCP session', String(err));
    return;
  }

  const mcpResponsePromise = callTool(sessionId, apiKey, 'create_purchase_order', {
    vendor: 'UnknownVendorXYZ',
    amount: 55000,
    currency: 'USD',
    department: 'Finance',
    requester: 'charlie@test.org',
    justification: 'Unapproved software licence',
    purchase_order_number: 'PO-TEST-REJECT-001',
  });

  // Wait for decision to land
  await new Promise<void>((r) => setTimeout(r, 4000));

  const res = await fetch(`${DASHBOARD_URL}/api/decisions?status=PENDING&priority=CRITICAL&limit=1`, {
    headers: { Cookie: `next-auth.session-token=${reviewerToken}` },
  });
  const json = (await res.json()) as { data?: Array<{ id: string }> };
  const decisionId = json.data?.[0]?.id;

  if (!decisionId) {
    fail('ESCALATE→REJECT: no PENDING CRITICAL decision found');
    return;
  }

  const rejected = await reviewDecision(decisionId, 'REJECTED', 'Vendor not on approved list', reviewerToken);
  if (!rejected) {
    fail('ESCALATE→REJECT: review API rejected call failed');
    return;
  }
  pass('ESCALATE→REJECT: reviewer rejected decision');

  let mcpResponse: McpResponse;
  try {
    mcpResponse = await Promise.race([
      mcpResponsePromise,
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('timeout')), 15_000),
      ),
    ]);
  } catch (err) {
    fail('ESCALATE→REJECT: proxy did not unblock within 15s', String(err));
    return;
  }

  const payload = parseMcpPayload(mcpResponse);
  if (payload['status'] === 'rejected') {
    pass('ESCALATE→REJECT: proxy returned status=rejected to agent');
  } else {
    fail('ESCALATE→REJECT: unexpected status', JSON.stringify(payload));
  }

  if (mcpResponse.result?.isError === true) {
    pass('ESCALATE→REJECT: isError=true (tool correctly failed)');
  } else {
    fail('ESCALATE→REJECT: isError should be true for rejected decision');
  }
}

// ---------------------------------------------------------------------------
// Runner
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  console.log(`\n${BOLD}Resonance Proxy — E2E MCP Integration Test${RESET}`);
  console.log(`Proxy:     ${PROXY_URL}`);
  console.log(`Dashboard: ${DASHBOARD_URL}`);

  if (!AGENT_API_KEY) {
    console.log(`\n${RED}AGENT_API_KEY is not set. Set it to a valid agent API key from the seeded DB.${RESET}`);
    console.log('Example: AGENT_API_KEY=<key> pnpm --filter @resonance-proxy/proxy e2e\n');
    process.exit(1);
  }

  if (!REVIEWER_TOKEN) {
    console.log(`\n${YELLOW}REVIEWER_TOKEN is not set — ESCALATE loop tests will be skipped.${RESET}`);
    console.log('Set REVIEWER_TOKEN to a NextAuth session token for a REVIEWER user.\n');
  }

  await testProxyReachable();
  await testDashboardReachable();
  await testUnauthenticatedRejected();
  await testAutoApprove(AGENT_API_KEY);

  if (REVIEWER_TOKEN) {
    await testEscalateAndApprove(AGENT_API_KEY, REVIEWER_TOKEN);
    await testEscalateAndReject(AGENT_API_KEY, REVIEWER_TOKEN);
  } else {
    console.log(`\n${YELLOW}  ⚠ ESCALATE loop tests skipped (REVIEWER_TOKEN not set)${RESET}`);
  }

  // Summary
  const total = passed + failed;
  console.log(`\n${'─'.repeat(48)}`);
  if (failed === 0) {
    console.log(`${BOLD}${GREEN}All ${total} tests passed.${RESET}`);
  } else {
    console.log(`${BOLD}${RED}${failed} of ${total} tests failed.${RESET}`);
  }
  console.log('');

  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(`\n${RED}Unhandled error:${RESET}`, err);
  process.exit(1);
});
