import { readFileSync } from 'node:fs';
import { parse as parseYaml } from 'yaml';
import { ZodError } from 'zod';
import { policyFileSchema } from './types.js';
import type { PolicyFile } from './types.js';

/**
 * Parse a YAML policy string and validate it against the policy schema.
 *
 * @param yamlString - Raw YAML content
 * @returns Validated and transformed PolicyFile
 * @throws Error with descriptive message on parse or validation failure
 */
export function parsePolicy(yamlString: string): PolicyFile {
  let raw: unknown;

  try {
    raw = parseYaml(yamlString);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`YAML parse error: ${message}`, { cause: err });
  }

  if (raw === null || raw === undefined || typeof raw !== 'object') {
    throw new Error('Policy file must be a YAML object (got null or non-object)');
  }

  try {
    return policyFileSchema.parse(raw);
  } catch (err: unknown) {
    if (err instanceof ZodError) {
      const details = err.issues
        .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
        .join('\n');
      throw new Error(`Policy validation failed:\n${details}`, { cause: err });
    }
    throw err;
  }
}

/**
 * Read a YAML policy file from disk and parse it.
 *
 * @param filePath - Absolute or relative path to the YAML file
 * @returns Validated and transformed PolicyFile
 * @throws Error if the file cannot be read or fails validation
 */
export function loadPolicyFile(filePath: string): PolicyFile {
  let content: string;

  try {
    content = readFileSync(filePath, 'utf-8');
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to read policy file "${filePath}": ${message}`, { cause: err });
  }

  return parsePolicy(content);
}
