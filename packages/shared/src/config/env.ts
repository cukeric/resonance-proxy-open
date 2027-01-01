import { z } from 'zod';

/**
 * Zod schema for environment variable validation.
 * Validated at startup to fail fast on misconfiguration.
 */
const envSchema = z.object({
  /** PostgreSQL connection string (required) */
  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL is required')
    .url('DATABASE_URL must be a valid URL'),

  /** Port for the MCP proxy server */
  PROXY_PORT: z
    .string()
    .default('3001')
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(1).max(65535)),

  /** URL of the Next.js dashboard */
  DASHBOARD_URL: z.string().url().optional(),

  /** NextAuth.js session secret */
  NEXTAUTH_SECRET: z.string().min(1).optional(),

  /** HMAC secret for hashing and verifying agent API keys (min 16 chars) */
  API_KEY_SECRET: z.string().min(16, 'API_KEY_SECRET must be at least 16 characters'),

  /** Path to the governance policy YAML file */
  POLICY_PATH: z.string().default('policies/default.yaml'),

  /** Log level */
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace'])
    .default('info'),

  /** How long the proxy holds an ESCALATE decision waiting for review (ms). Default: 5 minutes */
  PROXY_ESCALATION_TIMEOUT_MS: z
    .string()
    .default('300000')
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(1000)),

  /** How often the proxy polls for a review decision on ESCALATE holds (ms). Default: 2 seconds */
  PROXY_ESCALATION_POLL_INTERVAL_MS: z
    .string()
    .default('2000')
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(500)),
});

export type Env = z.infer<typeof envSchema>;

/**
 * Parse and validate environment variables.
 * Call once at application startup. Throws on invalid configuration.
 */
export function validateEnv(env: Record<string, string | undefined> = process.env): Env {
  const result = envSchema.safeParse(env);

  if (!result.success) {
    const formatted = result.error.flatten().fieldErrors;
    const messages = Object.entries(formatted)
      .map(([field, errors]) => `  ${field}: ${(errors ?? []).join(', ')}`)
      .join('\n');

    throw new Error(
      `Environment validation failed:\n${messages}\n\nCheck your .env file against .env.example.`
    );
  }

  return result.data;
}
