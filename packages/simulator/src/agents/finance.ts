/**
 * FinanceAgent — simulates a finance AI agent.
 *
 * All scenarios use the `reallocate_budget` tool which always ESCALATES
 * (budget reallocations require immediate human approval per policy).
 */

import { McpClient } from '../client.js';
import { SCENARIOS_BY_AGENT } from '../scenarios.js';

const SCENARIOS = SCENARIOS_BY_AGENT.finance;

export async function runFinanceAgent(
  proxyUrl: string,
  apiKey: string,
  intervalMs: number,
  signal: AbortSignal,
): Promise<void> {
  const client = new McpClient({
    proxyUrl,
    agentKey: apiKey,
    agentName: 'FinanceAgent',
  });

  console.log('[FinanceAgent] Connecting to proxy...');
  try {
    await client.connect();
  } catch (err) {
    console.error(`[FinanceAgent] Failed to connect after retries: ${String(err)}`);
    return;
  }
  console.log('[FinanceAgent] ✓ Connected — starting finance scenario loop');

  let scenarioIndex = 0;

  while (!signal.aborted) {
    const scenario = SCENARIOS[scenarioIndex % SCENARIOS.length]!;
    scenarioIndex++;

    const amount = (scenario.args['amount'] as number) ?? 0;
    const from = (scenario.args['fromDepartment'] as string) ?? '?';
    const to = (scenario.args['toDepartment'] as string) ?? '?';

    console.log(
      `[FinanceAgent] → ${scenario.toolName} | ${from} → ${to} | $${amount.toLocaleString()}`,
    );

    try {
      const result = await client.callTool(scenario.toolName, scenario.args);

      if (!result) {
        console.error('[FinanceAgent] No result — session lost');
        break;
      }

      const text = result.content[0]?.text ?? '';

      if (result.isError) {
        console.error(`[FinanceAgent] ✗ Error: ${text}`);
      } else if (text.includes('APPROVED') && !text.includes('not approved')) {
        console.log(`[FinanceAgent] ✅ APPROVED — $${amount.toLocaleString()} reallocation ${from}→${to}`);
      } else if (text.includes('REJECTED')) {
        console.log(`[FinanceAgent] ❌ REJECTED — $${amount.toLocaleString()} reallocation blocked by reviewer`);
      } else if (text.includes('timed out') || text.includes('timeout')) {
        console.log(`[FinanceAgent] ⏱ TIMEOUT — $${amount.toLocaleString()} reallocation escalation timed out`);
      } else {
        // ESCALATE hold — waiting for reviewer
        console.log(`[FinanceAgent] 🔴 ESCALATED — waiting for reviewer... ($${amount.toLocaleString()} ${from}→${to})`);
      }
    } catch (err) {
      console.error(`[FinanceAgent] ✗ Tool call failed: ${String(err)}`);
    }

    await sleepAbortable(intervalMs, signal);
  }

  console.log('[FinanceAgent] Stopped.');
}

function sleepAbortable(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      resolve();
    }, { once: true });
  });
}
