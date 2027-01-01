import type { PolicyCondition, PolicyRule } from './types.js';
import type { RuleOperator } from '../config/constants.js';

/**
 * Evaluate a single condition against a context object.
 *
 * - Looks up `condition.field` in the context via bracket notation.
 * - Missing fields return false (never throws).
 * - String comparisons (eq, neq, contains, startsWith) are case-insensitive.
 * - Numeric comparisons (gt, gte, lt, lte) return false if either side is not a number.
 */
export function evaluateCondition(
  condition: PolicyCondition,
  context: Record<string, unknown>,
): boolean {
  const contextValue: unknown = context[condition.field];

  // Missing field in context always fails
  if (contextValue === undefined || contextValue === null) {
    return false;
  }

  const operator: RuleOperator = condition.operator;
  const ruleValue = condition.value;

  switch (operator) {
    case 'eq':
      return toComparableString(contextValue) === toComparableString(ruleValue);

    case 'neq':
      return toComparableString(contextValue) !== toComparableString(ruleValue);

    case 'gt':
      return isNumericPair(contextValue, ruleValue) && toNum(contextValue) > toNum(ruleValue);

    case 'gte':
      return isNumericPair(contextValue, ruleValue) && toNum(contextValue) >= toNum(ruleValue);

    case 'lt':
      return isNumericPair(contextValue, ruleValue) && toNum(contextValue) < toNum(ruleValue);

    case 'lte':
      return isNumericPair(contextValue, ruleValue) && toNum(contextValue) <= toNum(ruleValue);

    case 'contains':
      return typeof contextValue === 'string' &&
        typeof ruleValue === 'string' &&
        contextValue.toLowerCase().includes(ruleValue.toLowerCase());

    case 'startsWith':
      return typeof contextValue === 'string' &&
        typeof ruleValue === 'string' &&
        contextValue.toLowerCase().startsWith(ruleValue.toLowerCase());

    default: {
      // Exhaustive check — should never reach here with validated operators
      const _exhaustive: never = operator;
      return _exhaustive;
    }
  }
}

/**
 * Evaluate a rule against a context object.
 * Uses AND logic: all conditions must match for the rule to match.
 * An empty conditions array always returns true (catch-all rule).
 */
export function evaluateRule(
  rule: PolicyRule,
  context: Record<string, unknown>,
): boolean {
  // Empty conditions = catch-all
  if (rule.conditions.length === 0) {
    return true;
  }

  return rule.conditions.every((condition) => evaluateCondition(condition, context));
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/** Convert a value to a lowercase string for case-insensitive comparison */
function toComparableString(value: unknown): string {
  return String(value).toLowerCase();
}

/** Check whether both values can be treated as numbers */
function isNumericPair(a: unknown, b: unknown): boolean {
  return typeof toNum(a) === 'number' &&
    !Number.isNaN(toNum(a)) &&
    typeof toNum(b) === 'number' &&
    !Number.isNaN(toNum(b));
}

/** Coerce a value to a number (returns NaN for non-numeric values) */
function toNum(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    return parsed;
  }
  return NaN;
}
