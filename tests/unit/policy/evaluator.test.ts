import { describe, it, expect } from 'vitest'
import { evaluateCondition, evaluateRule } from '@shared/policy/evaluator.js'

/**
 * Helper to build a rule-like object for evaluateRule tests.
 */
function makeRule(
  conditions: Array<{ field: string; operator: string; value: string | number }>,
  overrides?: Partial<{
    name: string
    action: string
    priority: string
    risk: string
    explanation: string
  }>,
): {
  name: string
  conditions: Array<{ field: string; operator: string; value: string | number }>
  action: string
  priority: string
  risk: string
  explanation: string
} {
  return {
    name: overrides?.name ?? 'test-rule',
    conditions,
    action: overrides?.action ?? 'batch',
    priority: overrides?.priority ?? 'standard',
    risk: overrides?.risk ?? 'medium',
    explanation: overrides?.explanation ?? 'test explanation',
  }
}

describe('StructuredRuleEvaluator', () => {
  it('evaluates gt: financialExposure > 5000', () => {
    // Arrange
    const condition = { field: 'financialExposure', operator: 'gt', value: 5000 }
    const context = { financialExposure: 7500 }

    // Act
    const result = evaluateCondition(condition, context)

    // Assert
    expect(result).toBe(true)
  })

  it('evaluates lte: financialExposure <= 1000', () => {
    // Arrange
    const condition = { field: 'financialExposure', operator: 'lte', value: 1000 }
    const context = { financialExposure: 500 }

    // Act
    const result = evaluateCondition(condition, context)

    // Assert
    expect(result).toBe(true)
  })

  it('evaluates eq: toolName eq "reallocate_budget"', () => {
    // Arrange
    const condition = { field: 'toolName', operator: 'eq', value: 'reallocate_budget' }
    const context = { toolName: 'reallocate_budget' }

    // Act
    const result = evaluateCondition(condition, context)

    // Assert
    expect(result).toBe(true)
  })

  it('evaluates neq: domain neq "general"', () => {
    // Arrange
    const condition = { field: 'domain', operator: 'neq', value: 'general' }
    const context = { domain: 'procurement' }

    // Act
    const result = evaluateCondition(condition, context)

    // Assert
    expect(result).toBe(true)
  })

  it('evaluates contains: vendor contains "Acme"', () => {
    // Arrange
    const condition = { field: 'vendor', operator: 'contains', value: 'Acme' }
    const context = { vendor: 'Acme Industrial' }

    // Act
    const result = evaluateCondition(condition, context)

    // Assert
    expect(result).toBe(true)
  })

  it('evaluates startsWith: toolName startsWith "create_"', () => {
    // Arrange
    const condition = { field: 'toolName', operator: 'startsWith', value: 'create_' }
    const context = { toolName: 'create_purchase_order' }

    // Act
    const result = evaluateCondition(condition, context)

    // Assert
    expect(result).toBe(true)
  })

  it('evaluates empty conditions array as always-true (catch-all)', () => {
    // Arrange
    const rule = makeRule([])

    // Act
    const result = evaluateRule(rule, {})

    // Assert
    expect(result).toBe(true)
  })

  it('AND logic: all conditions must match for rule to fire', () => {
    // Arrange — both conditions must be true
    const rule = makeRule([
      { field: 'financialExposure', operator: 'gt', value: 1000 },
      { field: 'financialExposure', operator: 'lte', value: 5000 },
    ])
    const matchingContext = { financialExposure: 3000 }
    const nonMatchingContext = { financialExposure: 7000 }

    // Act
    const matchResult = evaluateRule(rule, matchingContext)
    const noMatchResult = evaluateRule(rule, nonMatchingContext)

    // Assert
    expect(matchResult).toBe(true)
    expect(noMatchResult).toBe(false)
  })

  it('returns false for unmatched conditions', () => {
    // Arrange — value is less than threshold
    const condition = { field: 'financialExposure', operator: 'gt', value: 5000 }
    const context = { financialExposure: 2000 }

    // Act
    const result = evaluateCondition(condition, context)

    // Assert
    expect(result).toBe(false)
  })

  it('handles missing field gracefully (returns false, does not throw)', () => {
    // Arrange — field not present in context
    const condition = { field: 'financialExposure', operator: 'gt', value: 5000 }
    const context = {}

    // Act
    const result = evaluateCondition(condition, context)

    // Assert
    expect(result).toBe(false)
  })

  it('handles null financial exposure with numeric operators (returns false)', () => {
    // Arrange
    const condition = { field: 'financialExposure', operator: 'gt', value: 5000 }
    const context = { financialExposure: null }

    // Act
    const result = evaluateCondition(condition, context)

    // Assert
    expect(result).toBe(false)
  })

  it('handles negative numbers correctly', () => {
    // Arrange
    const condition = { field: 'financialExposure', operator: 'gt', value: -100 }
    const context = { financialExposure: -50 }

    // Act
    const result = evaluateCondition(condition, context)

    // Assert — -50 > -100 is true
    expect(result).toBe(true)
  })

  it('handles decimal precision (1000.01 > 1000 = true)', () => {
    // Arrange
    const condition = { field: 'financialExposure', operator: 'gt', value: 1000 }
    const context = { financialExposure: 1000.01 }

    // Act
    const result = evaluateCondition(condition, context)

    // Assert
    expect(result).toBe(true)
  })

  it('string comparisons are case-insensitive', () => {
    // Arrange
    const condition = { field: 'vendor', operator: 'eq', value: 'acme' }
    const context = { vendor: 'ACME' }

    // Act
    const result = evaluateCondition(condition, context)

    // Assert
    expect(result).toBe(true)
  })

  // Unknown operator validation is tested at the parser level
  // (see parser.test.ts: "rejects policy with invalid rule condition syntax").
  // The evaluator trusts that inputs are pre-validated by the parser.
})
