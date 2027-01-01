/**
 * Resonance Proxy — Agent Simulator
 *
 * Starts 3 AI agent loops that send real MCP tool calls to the proxy,
 * generating governed decisions for dashboard testing.
 *
 * Usage:
 *   pnpm simulate                     # run all 3 agents, 15s interval
 *   pnpm simulate --fast              # run all 3 agents, 3s interval
 *   pnpm simulate --agent procurement # run only ProcurementBot
 *   pnpm simulate --agent finance     # run only FinanceAgent
 *   pnpm simulate --agent hr          # run only HRAssistant
 *
 * Environment variables:
 *   PROXY_URL              - proxy base URL (default: http://localhost:3001)
 *   PROCUREMENT_API_KEY    - ProcurementBot API key (default: rp_test_procurement_key_01)
 *   FINANCE_API_KEY        - FinanceAgent API key (default: rp_test_finance_key_01)
 *   HR_API_KEY             - HRAssistant API key (default: rp_test_hr_key_01)
 */

import { runProcurementBot } from './agents/procurement.js';
import { runFinanceAgent } from './agents/finance.js';
import { runHRAssistant } from './agents/hr.js';

// ---------------------------------------------------------------------------
// CLI args
// ---------------------------------------------------------------------------

const args = process.argv.slice(2);
const isFast = args.includes('--fast');
const agentFlag = (() => {
  const idx = args.indexOf('--agent');
  return idx !== -1 ? args[idx + 1] : null;
})();

const INTERVAL_MS = isFast ? 3_000 : 15_000;

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const PROXY_URL = process.env['PROXY_URL'] ?? 'http://localhost:3001';
const PROCUREMENT_API_KEY = process.env['PROCUREMENT_API_KEY'] ?? 'rp_test_procurement_key_01';
const FINANCE_API_KEY = process.env['FINANCE_API_KEY'] ?? 'rp_test_finance_key_01';
const HR_API_KEY = process.env['HR_API_KEY'] ?? 'rp_test_hr_key_01';

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

const controller = new AbortController();

process.on('SIGINT', () => {
  console.log('\nShutting down simulator...');
  controller.abort();
});
process.on('SIGTERM', () => controller.abort());

const mode = isFast ? 'FAST (3s)' : 'STANDARD (15s)';
const agentFilter = agentFlag ?? 'all';

console.log('╔══════════════════════════════════════════════════╗');
console.log('║       Resonance Proxy — Agent Simulator          ║');
console.log('╚══════════════════════════════════════════════════╝');
console.log(`  Proxy URL: ${PROXY_URL}`);
console.log(`  Mode:      ${mode}`);
console.log(`  Agents:    ${agentFilter}`);
console.log('');

const agentPromises: Promise<void>[] = [];

const shouldRun = (name: 'procurement' | 'finance' | 'hr'): boolean =>
  agentFlag === null || agentFlag === name;

if (shouldRun('procurement')) {
  agentPromises.push(
    runProcurementBot(PROXY_URL, PROCUREMENT_API_KEY, INTERVAL_MS, controller.signal),
  );
}

if (shouldRun('finance')) {
  // Stagger finance agent by 2s to avoid simultaneous connects
  agentPromises.push(
    new Promise<void>((resolve) => {
      setTimeout(
        () => runFinanceAgent(PROXY_URL, FINANCE_API_KEY, INTERVAL_MS, controller.signal).then(resolve),
        2_000,
      );
    }),
  );
}

if (shouldRun('hr')) {
  // Stagger HR agent by 4s
  agentPromises.push(
    new Promise<void>((resolve) => {
      setTimeout(
        () => runHRAssistant(PROXY_URL, HR_API_KEY, INTERVAL_MS, controller.signal).then(resolve),
        4_000,
      );
    }),
  );
}

if (agentPromises.length === 0) {
  console.error(`Unknown agent: "${agentFlag}". Use: procurement | finance | hr`);
  process.exit(1);
}

await Promise.all(agentPromises);
console.log('Simulator exited.');
