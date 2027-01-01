import pino from 'pino';
import { APP_NAME, APP_VERSION } from './config/constants.js';

/**
 * Application-wide Pino logger.
 * JSON format for structured logging.
 * Supports correlation IDs via child loggers.
 */
export const logger = pino({
  name: APP_NAME,
  level: process.env['LOG_LEVEL'] ?? 'info',
  formatters: {
    level(label) {
      return { level: label };
    },
  },
  base: {
    service: APP_NAME,
    version: APP_VERSION,
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  // Redact sensitive fields — never log credentials or PII
  redact: {
    paths: [
      'password',
      'passwordHash',
      'apiKey',
      'apiKeyHash',
      'authorization',
      'cookie',
      'X-Agent-Key',
    ],
    censor: '[REDACTED]',
  },
});

/**
 * Create a child logger with a correlation ID.
 * Use for request-scoped logging to trace operations across services.
 */
export function createCorrelationLogger(correlationId: string): pino.Logger {
  return logger.child({ correlationId });
}

export type Logger = pino.Logger;
