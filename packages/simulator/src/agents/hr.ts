/**
 * HRAssistant — simulates an HR AI agent.
 *
 * All scenarios use the `update_employee_record` tool which always BATCHES
 * (employee record changes require batched human review per policy).
 * Zero AUTO_APPROVE or ESCALATE outcomes from this agent.
 */

import { McpClient } from '../client.js';
import { SCENARIOS_BY_AGENT } from '../scenarios.js';

const SCENARIOS = SCENARIOS_BY_AGENT.hr;

export async function runHRAssistant(
  proxyUrl: string,
  apiKey: string,
  intervalMs: number,
  signal: AbortSignal,
): Promise<void> {
  const client = new McpClient({
    proxyUrl,
    agentKey: apiKey,
    agentName: 'HRAssistant',
  });

  console.log('[HRAssistant] Connecting to proxy...');
  try {
    await client.connect();
  } catch (err) {
    console.error(`[HRAssistant] Failed to connect after retries: ${String(err)}`);
    return;
  }
  console.log('[HRAssistant] ✓ Connected — starting HR scenario loop');

  let scenarioIndex = 0;

  while (!signal.aborted) {
    const scenario = SCENARIOS[scenarioIndex % SCENARIOS.length]!;
    scenarioIndex++;

    const employeeId = (scenario.args['employeeId'] as string) ?? 'EMP-?';
    const field = (scenario.args['field'] as string) ?? 'field';
    const changeType = (scenario.args['changeType'] as string) ?? 'update';

    console.log(
      `[HRAssistant] → ${scenario.toolName} | ${employeeId} | ${changeType}: ${field}`,
    );

    try {
      const result = await client.callTool(scenario.toolName, scenario.args);

      if (!result) {
        console.error('[HRAssistant] No result — session lost');
        break;
      }

      const text = result.content[0]?.text ?? '';

      if (result.isError) {
        console.error(`[HRAssistant] ✗ Error: ${text}`);
      } else if (text.includes('APPROVED')) {
        console.log(`[HRAssistant] ✅ APPROVED — ${changeType} for ${employeeId}`);
      } else if (text.includes('REJECTED')) {
        console.log(`[HRAssistant] ❌ REJECTED — ${changeType} for ${employeeId}`);
      } else {
        console.log(`[HRAssistant] 🟡 BATCHED — ${changeType} for ${employeeId} queued for reviewer`);
      }
    } catch (err) {
      console.error(`[HRAssistant] ✗ Tool call failed: ${String(err)}`);
    }

    await sleepAbortable(intervalMs, signal);
  }

  console.log('[HRAssistant] Stopped.');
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
