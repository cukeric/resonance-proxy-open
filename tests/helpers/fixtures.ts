/**
 * Test fixture IDs and factory functions.
 *
 * IDs correspond to the seed data created by prisma/seed.ts so that
 * integration and E2E tests can reference real database records.
 */

// ---------------------------------------------------------------------------
// Seed data IDs (must match prisma/seed.ts)
// ---------------------------------------------------------------------------

export const SEED_ORG_ID = 'clorg000000democorp0001'

export const SEED_USERS = {
  admin: {
    id: 'clusr000000admin000001',
    email: 'admin@democorp.com',
    name: 'Alex Chen',
    role: 'ADMIN' as const,
  },
  reviewer: {
    id: 'clusr000000reviewer001',
    email: 'reviewer@democorp.com',
    name: 'Jordan Rivera',
    role: 'REVIEWER' as const,
  },
} as const

export const SEED_AGENTS = {
  procurement: {
    id: 'clagt000000procure0001',
    name: 'procurement-agent-01',
    agentType: 'procurement',
    apiKey: 'rp_test_procurement_key_01',
  },
  finance: {
    id: 'clagt000000finance0001',
    name: 'finance-agent-01',
    agentType: 'finance',
    apiKey: 'rp_test_finance_key_01',
  },
} as const

export const SEED_BATCH_IDS = {
  open: 'clbtc000000open00000001',
  closed: 'clbtc000000closed000001',
  reviewed: 'clbtc000000reviewed0001',
} as const

// ---------------------------------------------------------------------------
// Factory functions
// ---------------------------------------------------------------------------

let decisionCounter = 0

export interface CreateDecisionInput {
  toolName?: string
  domain?: string
  financialExposure?: number | null
  action?: 'AUTO_APPROVE' | 'BATCH' | 'BLOCK' | 'ESCALATE'
  status?: 'PENDING' | 'APPROVED' | 'REJECTED' | 'DEFERRED' | 'AUTO_APPROVED' | 'BLOCKED'
  priority?: 'CRITICAL' | 'STANDARD' | 'LOW'
  riskLevel?: 'HIGH' | 'MEDIUM' | 'LOW'
  agentId?: string
  orgId?: string
  batchId?: string | null
}

/**
 * Build a plain decision object suitable for use in unit test mocks or as
 * input to service-layer create functions in integration tests.
 */
export function buildDecision(overrides: CreateDecisionInput = {}): {
  correlationId: string
  agentId: string
  orgId: string
  domain: string
  priority: string
  riskLevel: string
  financialExposure: number | null
  action: string
  policyRef: string
  explanation: string
  toolName: string
  summary: string
  vendor: string
  status: string
  batchId: string | null
} {
  decisionCounter++
  const seq = String(decisionCounter).padStart(4, '0')

  return {
    correlationId: `corr_test_${seq}`,
    agentId: overrides.agentId ?? SEED_AGENTS.procurement.id,
    orgId: overrides.orgId ?? SEED_ORG_ID,
    domain: overrides.domain ?? 'procurement',
    priority: overrides.priority ?? 'STANDARD',
    riskLevel: overrides.riskLevel ?? 'MEDIUM',
    financialExposure: overrides.financialExposure ?? 3000,
    action: overrides.action ?? 'BATCH',
    policyRef: 'procurement.medium-value-purchase',
    explanation: 'Purchase $1,000-$5,000 — batched for review',
    toolName: overrides.toolName ?? 'create_purchase_order',
    summary: `Test purchase order #${seq}`,
    vendor: 'Test Vendor Inc.',
    status: overrides.status ?? 'PENDING',
    batchId: overrides.batchId ?? null,
  }
}

export interface CreateBatchInput {
  orgId?: string
  domain?: string | null
  status?: 'OPEN' | 'CLOSED' | 'REVIEWED'
  windowMinutes?: number
}

/**
 * Build a plain batch object for test use.
 */
export function buildBatch(overrides: CreateBatchInput = {}): {
  orgId: string
  domain: string | null
  status: string
  windowStart: Date
  windowEnd: Date
} {
  const now = new Date()
  const windowMinutes = overrides.windowMinutes ?? 60

  return {
    orgId: overrides.orgId ?? SEED_ORG_ID,
    domain: overrides.domain ?? null,
    status: overrides.status ?? 'OPEN',
    windowStart: now,
    windowEnd: new Date(now.getTime() + windowMinutes * 60 * 1000),
  }
}
