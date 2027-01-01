import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * Hash an API key using HMAC-SHA256 with a server-side secret.
 * The secret MUST come from environment variables in production.
 */
export function hashApiKey(rawKey: string, secret: string): string {
  return createHmac('sha256', secret).update(rawKey).digest('hex');
}

/**
 * Generate a new random API key with the rp_ prefix.
 * Format: rp_{32 random hex characters}
 */
export function generateApiKey(): string {
  return `rp_${randomBytes(16).toString('hex')}`;
}

/**
 * Constant-time comparison of two API key hashes to prevent timing attacks.
 */
export function verifyApiKeyHash(candidateHash: string, storedHash: string): boolean {
  if (candidateHash.length !== storedHash.length) return false;
  const a = Buffer.from(candidateHash, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}
