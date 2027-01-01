/** Application name */
export const APP_NAME = 'Resonance Proxy' as const;

/** Application version — keep in sync with root package.json */
export const APP_VERSION = '0.1.0' as const;

/** Default batch interval in minutes */
export const DEFAULT_BATCH_INTERVAL_MINUTES = 60;

/** Default port for the MCP proxy server */
export const DEFAULT_PROXY_PORT = 3001;

/** Dashboard polling interval in milliseconds (30 seconds) */
export const DASHBOARD_POLL_INTERVAL_MS = 30_000;

/** Maximum API response page size */
export const MAX_PAGE_SIZE = 100;

/** Default API response page size */
export const DEFAULT_PAGE_SIZE = 20;

/** Rate limit: max requests per minute per agent */
export const AGENT_RATE_LIMIT_PER_MINUTE = 1000;

/** Supported rule operators for policy evaluation */
export const RULE_OPERATORS = [
  'eq',
  'neq',
  'gt',
  'gte',
  'lt',
  'lte',
  'contains',
  'startsWith',
] as const;

export type RuleOperator = (typeof RULE_OPERATORS)[number];
