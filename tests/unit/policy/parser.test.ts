import { describe, it, expect } from 'vitest'
import { parsePolicy } from '@shared/policy/parser.js'

const VALID_MINIMAL_YAML = `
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

describe('PolicyParser', () => {
  it('parses minimal valid YAML policy file', () => {
    // Arrange & Act
    const policy = parsePolicy(VALID_MINIMAL_YAML)

    // Assert
    expect(policy.version).toBe('1.0')
    expect(policy.organization).toBe('test')
    expect(policy.defaults.batchIntervalMinutes).toBe(60)
    expect(Object.keys(policy.domains)).toHaveLength(0)
    expect(Object.keys(policy.toolDomainMap)).toHaveLength(0)
  })

  it('parses valid YAML policy file', () => {
    // Arrange
    const yaml = FULL_POLICY_YAML

    // Act
    const policy = parsePolicy(yaml)

    // Assert
    expect(policy.version).toBe('1.0')
    expect(policy.organization).toBe('demo-corp')
    expect(policy.defaults.batchIntervalMinutes).toBe(60)
    expect(policy.defaults.defaultAction).toBe('BATCH')
    expect(policy.defaults.defaultPriority).toBe('STANDARD')
    expect(policy.defaults.defaultRisk).toBe('MEDIUM')
    expect(policy.toolDomainMap).toEqual({
      create_purchase_order: 'procurement',
      approve_invoice: 'finance',
      reallocate_budget: 'finance',
      update_employee_record: 'hr',
    })
    expect(Object.keys(policy.domains)).toEqual(['procurement', 'finance', 'hr', 'general'])
    expect(policy.domains['procurement']?.rules).toHaveLength(3)
    expect(policy.domains['finance']?.rules).toHaveLength(1)
    expect(policy.domains['hr']?.rules).toHaveLength(1)
    expect(policy.domains['general']?.rules).toHaveLength(1)
  })

  it("rejects policy missing required 'version' field", () => {
    // Arrange
    const yaml = `
organization: "test"
defaults:
  batchIntervalMinutes: 60
  defaultAction: batch
  defaultPriority: standard
  defaultRisk: medium
toolDomainMap: {}
domains: {}
`

    // Act & Assert
    expect(() => parsePolicy(yaml)).toThrow()
  })

  it('rejects policy with invalid rule condition syntax', () => {
    // Arrange — 'regex' is not a valid operator
    const yaml = `
version: "1.0"
organization: "test"
defaults:
  batchIntervalMinutes: 60
  defaultAction: batch
  defaultPriority: standard
  defaultRisk: medium
toolDomainMap: {}
domains:
  general:
    rules:
      - name: "bad-condition"
        conditions:
          - field: toolName
            operator: regex
            value: ".*"
        action: batch
        priority: standard
        risk: medium
        explanation: "Invalid operator test"
`

    // Act & Assert
    expect(() => parsePolicy(yaml)).toThrow()
  })

  it('rejects policy with unknown action type', () => {
    // Arrange — 'pause' is not a valid action
    const yaml = `
version: "1.0"
organization: "test"
defaults:
  batchIntervalMinutes: 60
  defaultAction: batch
  defaultPriority: standard
  defaultRisk: medium
toolDomainMap: {}
domains:
  general:
    rules:
      - name: "bad-action"
        conditions: []
        action: pause
        priority: standard
        risk: medium
        explanation: "Unknown action test"
`

    // Act & Assert
    expect(() => parsePolicy(yaml)).toThrow()
  })

  it('handles empty rules array gracefully', () => {
    // Arrange
    const yaml = `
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
    rules: []
`

    // Act
    const policy = parsePolicy(yaml)

    // Assert
    expect(policy.domains['procurement']?.rules).toEqual([])
  })

  it('validates domain names are lowercase alphanumeric', () => {
    // Arrange — 'My Domain!' contains uppercase, space, and special characters
    const yaml = `
version: "1.0"
organization: "test"
defaults:
  batchIntervalMinutes: 60
  defaultAction: batch
  defaultPriority: standard
  defaultRisk: medium
toolDomainMap: {}
domains:
  "My Domain!":
    rules: []
`

    // Act & Assert
    expect(() => parsePolicy(yaml)).toThrow()
  })

  it('validates batchInterval is positive integer', () => {
    // Arrange — negative batchIntervalMinutes
    const negativeYaml = `
version: "1.0"
organization: "test"
defaults:
  batchIntervalMinutes: -5
  defaultAction: batch
  defaultPriority: standard
  defaultRisk: medium
toolDomainMap: {}
domains: {}
`

    const zeroYaml = `
version: "1.0"
organization: "test"
defaults:
  batchIntervalMinutes: 0
  defaultAction: batch
  defaultPriority: standard
  defaultRisk: medium
toolDomainMap: {}
domains: {}
`

    // Act & Assert
    expect(() => parsePolicy(negativeYaml)).toThrow()
    expect(() => parsePolicy(zeroYaml)).toThrow()
  })

  it('preserves rule ordering within domains', () => {
    // Arrange — define 3 rules in a specific order
    const yaml = `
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
      - name: "first-rule"
        conditions: []
        action: escalate
        priority: critical
        risk: high
        explanation: "First rule"
      - name: "second-rule"
        conditions: []
        action: batch
        priority: standard
        risk: medium
        explanation: "Second rule"
      - name: "third-rule"
        conditions: []
        action: auto_approve
        priority: low
        risk: low
        explanation: "Third rule"
`

    // Act
    const policy = parsePolicy(yaml)

    // Assert
    const ruleNames = policy.domains['procurement']?.rules.map((r) => r.name)
    expect(ruleNames).toEqual(['first-rule', 'second-rule', 'third-rule'])
  })

  it('rejects duplicate rule names within same domain', () => {
    // Arrange — two rules named "foo" in the same domain
    const yaml = `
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
      - name: "foo"
        conditions: []
        action: batch
        priority: standard
        risk: medium
        explanation: "First foo"
      - name: "foo"
        conditions: []
        action: escalate
        priority: critical
        risk: high
        explanation: "Duplicate foo"
`

    // Act & Assert
    expect(() => parsePolicy(yaml)).toThrow()
  })

  it('rejects toolDomainMap referencing undefined domain', () => {
    // Arrange — maps to "nonexistent" domain which is not defined
    const yaml = `
version: "1.0"
organization: "test"
defaults:
  batchIntervalMinutes: 60
  defaultAction: batch
  defaultPriority: standard
  defaultRisk: medium
toolDomainMap:
  some_tool: nonexistent
domains:
  procurement:
    rules: []
`

    // Act & Assert
    expect(() => parsePolicy(yaml)).toThrow(/toolDomainMap/)
  })

  it('allows toolDomainMap referencing "general" even without explicit domain', () => {
    // Arrange — "general" is a special fallback domain
    const yaml = `
version: "1.0"
organization: "test"
defaults:
  batchIntervalMinutes: 60
  defaultAction: batch
  defaultPriority: standard
  defaultRisk: medium
toolDomainMap:
  some_tool: general
domains: {}
`

    // Act — should not throw
    const policy = parsePolicy(yaml)

    // Assert
    expect(policy.toolDomainMap['some_tool']).toBe('general')
  })
})
