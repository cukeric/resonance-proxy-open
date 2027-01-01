/**
 * ProcurementBot — simulates a procurement AI agent.
 *
 * Generates all three decision outcomes:
 *   - AUTO_APPROVE: purchases under $1,000
 *   - BATCH: purchases $1,000–$5,000
 *   - ESCALATE: purchases over $5,000
 */

import { McpClient } from '../client.js';
import { SCENARIOS_BY_AGENT } from '../scenarios.js';

const SCENARIOS = SCENARIOS_BY_AGENT.procurement;

export async function runProcurementBot(
  proxyUrl: string,
  apiKey: string,
  intervalMs: number,
  signal: AbortSignal,
): Promise<void> {
  const client = new McpClient({
    proxyUrl,
    agentKey: apiKey,
    agentName: 'ProcurementBot',
  });

  console.log('[ProcurementBot] Connecting to proxy...');
  try {
    await client.connect();
  } catch (err) {
    console.error(`[ProcurementBot] Failed to connect after retries: ${String(err)}`);
    return;
  }
  console.log('[ProcurementBot] ✓ Connected — starting procurement scenario loop');

  let scenarioIndex = 0;

  while (!signal.aborted) {
    const scenario = SCENARIOS[scenarioIndex % SCENARIOS.length]!;
    scenarioIndex++;

    const amount = (scenario.args['financialExposure'] as number) ?? 0;
    const vendor = (scenario.args['vendor'] as string) ?? 'Unknown';
    const item = (scenario.args['item'] as string) ?? 'item';

    console.log(
      `[ProcurementBot] → ${scenario.toolName} | ${item} from ${vendor} | $${amount.toLocaleString()}`,
    );

    try {
      const result = await client.callTool(scenario.toolName, scenario.args);

      if (!result) {
        console.error('[ProcurementBot] No result — session lost');
        break;
      }

      const text = result.content[0]?.text ?? '';

      if (result.isError) {
        console.error(`[ProcurementBot] ✗ Error: ${text}`);
      } else if (text.includes('AUTO_APPROVED') || text.includes('auto-approved')) {
        console.log(`[ProcurementBot] ✅ AUTO_APPROVED — ${item} ($${amount})`);
      } else if (text.includes('ESCALATED') || text.includes('escalated') || text.includes('APPROVED') || text.includes('REJECTED')) {
        const status = text.includes('APPROVED') && !text.includes('not approved') ? 'APPROVED' :
                       text.includes('REJECTED') ? 'REJECTED' : 'ESCALATED';
        console.log(`[ProcurementBot] 🔴 ${status} — ${item} ($${amount})`);
      } else if (text.includes('batched') || text.includes('BATCH') || text.includes('queued')) {
        console.log(`[ProcurementBot] 🟡 BATCHED — ${item} ($${amount}) — awaiting reviewer`);
      } else {
        console.log(`[ProcurementBot] ℹ response: ${text.slice(0, 120)}`);
      }
    } catch (err) {
      console.error(`[ProcurementBot] ✗ Tool call failed: ${String(err)}`);
    }

    await sleepAbortable(intervalMs, signal);
  }

  console.log('[ProcurementBot] Stopped.');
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
