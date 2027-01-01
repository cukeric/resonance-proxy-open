import {
  matchPolicy,
  type PolicyFile,
  type DecisionClassification,
  type DecisionSummary,
} from '@resonance-proxy/shared';

export interface Classifier {
  classify(toolName: string, args: Record<string, unknown>): DecisionClassification;
  buildSummary(toolName: string, args: Record<string, unknown>): DecisionSummary;
}

export function createClassifier(policy: PolicyFile): Classifier {
  return {
    classify(toolName: string, args: Record<string, unknown>): DecisionClassification {
      const context: Record<string, unknown> = { ...args, toolName };
      return matchPolicy(policy, toolName, context);
    },

    buildSummary(toolName: string, args: Record<string, unknown>): DecisionSummary {
      const financialExposure =
        typeof args['financialExposure'] === 'number' ? args['financialExposure'] : null;
      const vendor = typeof args['vendor'] === 'string' ? args['vendor'] : null;
      const description = typeof args['description'] === 'string' ? args['description'] : null;

      const parts: string[] = [`Tool: ${toolName}`];
      if (vendor) parts.push(`Vendor: ${vendor}`);
      if (financialExposure !== null) parts.push(`Amount: $${financialExposure.toLocaleString()}`);
      if (description) parts.push(description);

      return {
        toolName,
        domain: '', // Set by caller from classification.domain
        financialExposure,
        vendor,
        summary: parts.join(' | '),
      };
    },
  };
}
