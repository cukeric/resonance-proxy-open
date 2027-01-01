import type { DecisionClassification } from '../types/decision.js';
import type { PolicyFile } from './types.js';
import { evaluateRule } from './evaluator.js';

/** The fallback domain when a tool has no explicit mapping */
const FALLBACK_DOMAIN = 'general';

/**
 * Match a tool invocation against a policy file and return a classification.
 *
 * Resolution order:
 *  1. Look up the tool's domain from `policy.toolDomainMap`.
 *  2. Evaluate that domain's rules top-to-bottom; first match wins.
 *  3. If no domain-specific rule matches, fall back to the "general" domain.
 *  4. If nothing matches at all, return defaults from the policy.
 *
 * @param policy  - Parsed and validated policy file
 * @param toolName - MCP tool name (e.g. "create_purchase_order")
 * @param context  - Evaluation context (toolName, financialExposure, vendor, etc.)
 * @returns DecisionClassification describing how the proxy should handle this action
 */
export function matchPolicy(
  policy: PolicyFile,
  toolName: string,
  context: Record<string, unknown>,
): DecisionClassification {
  const domain = policy.toolDomainMap[toolName] ?? FALLBACK_DOMAIN;
  const financialExposure = extractFinancialExposure(context);

  // Try domain-specific rules first
  const domainRules = policy.domains[domain];
  if (domainRules) {
    for (const rule of domainRules.rules) {
      if (evaluateRule(rule, context)) {
        return buildClassification(domain, rule.name, rule, financialExposure, policy);
      }
    }
  }

  // Fall back to general domain (if we weren't already checking it)
  if (domain !== FALLBACK_DOMAIN) {
    const generalRules = policy.domains[FALLBACK_DOMAIN];
    if (generalRules) {
      for (const rule of generalRules.rules) {
        if (evaluateRule(rule, context)) {
          return buildClassification(FALLBACK_DOMAIN, rule.name, rule, financialExposure, policy);
        }
      }
    }
  }

  // Nothing matched — use policy defaults
  return {
    domain,
    priority: policy.defaults.defaultPriority,
    riskLevel: policy.defaults.defaultRisk,
    financialExposure,
    action: policy.defaults.defaultAction,
    policyRef: 'defaults',
    explanation: 'No policy rule matched — applying default action',
    regulatoryRefs: [],
  };
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

interface MatchedRule {
  action: DecisionClassification['action'];
  priority: DecisionClassification['priority'];
  risk: DecisionClassification['riskLevel'];
  explanation: string;
}

function buildClassification(
  domain: string,
  ruleName: string,
  rule: MatchedRule,
  financialExposure: number | null,
  policy: PolicyFile,
): DecisionClassification {
  const regulatoryRefs = policy.compliance?.rule_mapping[ruleName] ?? [];
  return {
    domain,
    priority: rule.priority,
    riskLevel: rule.risk,
    financialExposure,
    action: rule.action,
    policyRef: `${domain}.${ruleName}`,
    explanation: rule.explanation,
    regulatoryRefs,
  };
}

function extractFinancialExposure(context: Record<string, unknown>): number | null {
  const value = context['financialExposure'];
  if (typeof value === 'number' && !Number.isNaN(value)) {
    return value;
  }
  return null;
}
