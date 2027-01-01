import { describe, it, expect } from 'vitest'
import { matchPolicy } from '@shared/policy/matcher.js'
import { parsePolicy } from '@shared/policy/parser.js'

const FULL_POLICY_YAML = `
version: "1.0"
organization: "demo-corp"
defaults:
  batchIntervalMinutes: 60
  defaultAction: batch
  defaultPriority: standard
  defaultRisk: medium
toolDomainMap:
  create_purchase_order: procurement
  approve_invoice: finance
  reallocate_budget: finance
  update_employee_record: hr
domains:
  procurement:
    rules:
      - name: "high-value-purchase"
        conditions:
          - field: financialExposure
            operator: gt
            value: 5000
        action: escalate
        priority: critical
        risk: high
        explanation: "Purchase exceeds $5,000 — requires immediate human approval"
      - name: "medium-value-purchase"
        conditions:
          - field: financialExposure
            operator: gt
            value: 1000
          - field: financialExposure
            operator: lte
            value: 5000
        action: batch
        priority: standard
        risk: medium
        explanation: "Purchase $1,000-$5,000 — batched for review"
      - name: "low-value-purchase"
        conditions:
          - field: financialExposure
            operator: lte
            value: 1000
        action: auto_approve
        priority: low
        risk: low
        explanation: "Purchase under $1,000 — auto-approved per policy"
  finance:
    rules:
      - name: "budget-reallocation"
        conditions:
          - field: toolName
            operator: eq
            value: "reallocate_budget"
        action: escalate
        priority: critical
        risk: high
        explanation: "Budget reallocation requires human approval"
  hr:
    rules:
      - name: "employee-record-update"
        conditions:
          - field: toolName
            operator: eq
            value: "update_employee_record"
        action: batch
        priority: standard
        risk: medium
        explanation: "Employee record updates batched for review"
  general:
    rules:
      - name: "catch-all"
        conditions: []
        action: batch
        priority: standard
        risk: low
        explanation: "Unclassified action — batched for review"
`

describe('PolicyMatcher', () => {
  it('matches first matching rule in domain (top-to-bottom priority)', () => {
    const policy = parsePolicy(FULL_POLICY_YAML)

    const result = matchPolicy(policy, 'create_purchase_order', { financialExposure: 7500 })

    expect(result.action).toBe('ESCALATE')
    expect(result.priority).toBe('CRITICAL')
    expect(result.riskLevel).toBe('HIGH')
  })

  it('falls through to general domain if no domain-specific match', () => {
    const policy = parsePolicy(FULL_POLICY_YAML)

    const result = matchPolicy(policy, 'unknown_tool', {})

    expect(result.action).toBe('BATCH')
    expect(result.priority).toBe('STANDARD')
    expect(result.riskLevel).toBe('LOW')
  })

  it('falls through to defaults if no rule matches at all', () => {
    const minimalYaml = `
version: "1.0"
organization: "test"
defaults:
  batchIntervalMinutes: 60
  defaultAction: batch
  defaultPriority: standard
  defaultRisk: medium
toolDomainMap: {}
domains:
  procurement:
    rules:
      - name: "high-only"
        conditions:
          - field: financialExposure
            operator: gt
            value: 10000
        action: escalate
        priority: critical
        risk: high
        explanation: "Very high value"
`
    const policy = parsePolicy(minimalYaml)

    const result = matchPolicy(policy, 'random_tool', {})

    expect(result.action).toBe('BATCH')
    expect(result.priority).toBe('STANDARD')
    expect(result.riskLevel).toBe('MEDIUM')
  })

  it('returns correct classification for high-value procurement', () => {
    const policy = parsePolicy(FULL_POLICY_YAML)

    const result = matchPolicy(policy, 'create_purchase_order', { financialExposure: 7500 })

    expect(result.action).toBe('ESCALATE')
    expect(result.priority).toBe('CRITICAL')
    expect(result.riskLevel).toBe('HIGH')
    expect(result.explanation).toBe('Purchase exceeds $5,000 — requires immediate human approval')
    expect(result.policyRef).toContain('procurement')
    expect(result.policyRef).toContain('high-value-purchase')
  })

  it('returns correct classification for low-value procurement', () => {
    const policy = parsePolicy(FULL_POLICY_YAML)

    const result = matchPolicy(policy, 'create_purchase_order', { financialExposure: 200 })

    expect(result.action).toBe('AUTO_APPROVE')
    expect(result.priority).toBe('LOW')
    expect(result.riskLevel).toBe('LOW')
    expect(result.explanation).toBe('Purchase under $1,000 — auto-approved per policy')
  })

  it("returns 'escalate' for budget reallocation", () => {
    const policy = parsePolicy(FULL_POLICY_YAML)

    const result = matchPolicy(policy, 'reallocate_budget', { toolName: 'reallocate_budget' })

    expect(result.action).toBe('ESCALATE')
    expect(result.priority).toBe('CRITICAL')
    expect(result.riskLevel).toBe('HIGH')
    expect(result.explanation).toBe('Budget reallocation requires human approval')
  })

  it("returns 'batch' for unclassified general action", () => {
    const policy = parsePolicy(FULL_POLICY_YAML)

    const result = matchPolicy(policy, 'unknown_tool', {})

    expect(result.action).toBe('BATCH')
    expect(result.priority).toBe('STANDARD')
    expect(result.riskLevel).toBe('LOW')
    expect(result.explanation).toBe('Unclassified action — batched for review')
  })

  it('includes policy reference in classification', () => {
    const policy = parsePolicy(FULL_POLICY_YAML)

    const result = matchPolicy(policy, 'create_purchase_order', { financialExposure: 7500 })

    expect(result.policyRef).toBe('procurement.high-value-purchase')
  })

  it('includes human-readable explanation in classification', () => {
    const policy = parsePolicy(FULL_POLICY_YAML)

    const result = matchPolicy(policy, 'create_purchase_order', { financialExposure: 3000 })

    expect(result.explanation).toBe('Purchase $1,000-$5,000 — batched for review')
    expect(typeof result.explanation).toBe('string')
    expect(result.explanation.length).toBeGreaterThan(0)
  })

  it('handles agent with unknown domain \u2192 general rules', () => {
    const policy = parsePolicy(FULL_POLICY_YAML)

    const result = matchPolicy(policy, 'send_email', { recipient: 'user@example.com' })

    expect(result.action).toBe('BATCH')
    expect(result.policyRef).toBe('general.catch-all')
  })

  it('handles empty policy rules \u2192 all decisions use defaults', () => {
    const emptyYaml = `
version: "1.0"
organization: "test"
defaults:
  batchIntervalMinutes: 60
  defaultAction: batch
  defaultPriority: standard
  defaultRisk: medium
toolDomainMap: {}
domains: {}
`
    const policy = parsePolicy(emptyYaml)

    const result = matchPolicy(policy, 'any_tool', { financialExposure: 9999 })

    expect(result.action).toBe('BATCH')
    expect(result.priority).toBe('STANDARD')
    expect(result.riskLevel).toBe('MEDIUM')
  })
})
