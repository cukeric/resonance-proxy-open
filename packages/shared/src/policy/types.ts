import { z } from 'zod';
import { RULE_OPERATORS } from '../config/constants.js';
import type { RuleOperator } from '../config/constants.js';
import type {
  DecisionAction,
  DecisionPriority,
  RiskLevel,
} from '../types/decision.js';

// ---------------------------------------------------------------------------
// YAML-to-TypeScript value maps
// Policy YAML files use lowercase values; the application uses uppercase enums.
// ---------------------------------------------------------------------------

const YAML_ACTION_MAP = {
  auto_approve: 'AUTO_APPROVE',
  batch: 'BATCH',
  block: 'BLOCK',
  escalate: 'ESCALATE',
} as const satisfies Record<string, DecisionAction>;

const YAML_PRIORITY_MAP = {
  critical: 'CRITICAL',
  standard: 'STANDARD',
  low: 'LOW',
} as const satisfies Record<string, DecisionPriority>;

const YAML_RISK_MAP = {
  high: 'HIGH',
  medium: 'MEDIUM',
  low: 'LOW',
} as const satisfies Record<string, RiskLevel>;

type YamlAction = keyof typeof YAML_ACTION_MAP;
type YamlPriority = keyof typeof YAML_PRIORITY_MAP;
type YamlRisk = keyof typeof YAML_RISK_MAP;

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------

/** Schema for a single rule condition */
export const conditionSchema = z.object({
  field: z.string().min(1, 'Condition field must not be empty'),
  operator: z.enum(RULE_OPERATORS),
  value: z.union([z.string(), z.number()]),
});

/** Schema for a single policy rule */
export const ruleSchema = z.object({
  name: z.string().min(1, 'Rule name must not be empty'),
  conditions: z.array(conditionSchema),
  action: z
    .enum(['auto_approve', 'batch', 'block', 'escalate'] as const)
    .transform((v: YamlAction): DecisionAction => YAML_ACTION_MAP[v]),
  priority: z
    .enum(['critical', 'standard', 'low'] as const)
    .transform((v: YamlPriority): DecisionPriority => YAML_PRIORITY_MAP[v]),
  risk: z
    .enum(['high', 'medium', 'low'] as const)
    .transform((v: YamlRisk): RiskLevel => YAML_RISK_MAP[v]),
  explanation: z.string().min(1, 'Rule explanation must not be empty'),
});

/** Schema for a domain's rule set with unique rule name validation */
export const domainRulesSchema = z.object({
  rules: z.array(ruleSchema).superRefine((rules, ctx) => {
    const seen = new Set<string>();
    for (let i = 0; i < rules.length; i++) {
      const rule = rules[i];
      if (!rule) continue;
      if (seen.has(rule.name)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate rule name "${rule.name}" within domain`,
          path: [i, 'name'],
        });
      }
      seen.add(rule.name);
    }
  }),
});

/** Schema for the defaults block */
export const defaultsSchema = z.object({
  batchIntervalMinutes: z
    .number()
    .int('batchIntervalMinutes must be an integer')
    .positive('batchIntervalMinutes must be positive'),
  defaultAction: z
    .enum(['auto_approve', 'batch', 'block', 'escalate'] as const)
    .transform((v: YamlAction): DecisionAction => YAML_ACTION_MAP[v]),
  defaultPriority: z
    .enum(['critical', 'standard', 'low'] as const)
    .transform((v: YamlPriority): DecisionPriority => YAML_PRIORITY_MAP[v]),
  defaultRisk: z
    .enum(['high', 'medium', 'low'] as const)
    .transform((v: YamlRisk): RiskLevel => YAML_RISK_MAP[v]),
});

/** Regex for valid domain names: lowercase alphanumeric + hyphens */
const DOMAIN_NAME_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Compliance framework entry */
export const complianceFrameworkSchema = z.object({
  id: z.string(),
  name: z.string(),
  jurisdiction: z.string(),
  applies_to: z.array(z.string()),
});

/** Compliance block — optional, maps rule names to regulatory framework IDs */
export const complianceBlockSchema = z.object({
  frameworks: z.array(complianceFrameworkSchema),
  rule_mapping: z.record(z.string(), z.array(z.string())),
}).optional();

/** Full policy file schema */
export const policyFileSchema = z.object({
  version: z.string().min(1, 'Policy version is required'),
  organization: z.string().min(1, 'Organization name is required'),
  defaults: defaultsSchema,
  toolDomainMap: z.record(z.string(), z.string()),
  compliance: complianceBlockSchema,
  domains: z
    .record(z.string(), domainRulesSchema)
    .superRefine((domains, ctx) => {
      for (const domainName of Object.keys(domains)) {
        if (!DOMAIN_NAME_REGEX.test(domainName)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Domain name "${domainName}" must be lowercase alphanumeric with hyphens only`,
            path: [domainName],
          });
        }
      }
    }),
}).superRefine((policy, ctx) => {
  const domainNames = new Set(Object.keys(policy.domains));
  for (const [toolName, domainName] of Object.entries(policy.toolDomainMap)) {
    if (domainName !== 'general' && !domainNames.has(domainName)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `toolDomainMap tool "${toolName}" maps to domain "${domainName}" which is not defined in domains`,
        path: ['toolDomainMap', toolName],
      });
    }
  }
});

// ---------------------------------------------------------------------------
// TypeScript types (inferred from validated/transformed Zod output)
// ---------------------------------------------------------------------------

/** A single condition within a rule */
export interface PolicyCondition {
  field: string;
  operator: RuleOperator;
  value: string | number;
}

/** A single policy rule (post-transform: actions/priority/risk are uppercase) */
export interface PolicyRule {
  name: string;
  conditions: PolicyCondition[];
  action: DecisionAction;
  priority: DecisionPriority;
  risk: RiskLevel;
  explanation: string;
}

/** Rules for a single domain */
export interface DomainRules {
  rules: PolicyRule[];
}

/** Policy defaults (post-transform: values are uppercase) */
export interface PolicyDefaults {
  batchIntervalMinutes: number;
  defaultAction: DecisionAction;
  defaultPriority: DecisionPriority;
  defaultRisk: RiskLevel;
}

/** Compliance framework entry */
export interface ComplianceFramework {
  id: string;
  name: string;
  jurisdiction: string;
  applies_to: string[];
}

/** Compliance block */
export interface ComplianceBlock {
  frameworks: ComplianceFramework[];
  rule_mapping: Record<string, string[]>;
}

/** Complete policy file (post-transform) */
export interface PolicyFile {
  version: string;
  organization: string;
  defaults: PolicyDefaults;
  toolDomainMap: Record<string, string>;
  compliance?: ComplianceBlock;
  domains: Record<string, DomainRules>;
}
