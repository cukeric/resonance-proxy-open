import { describe, it, expect } from 'vitest';
import { createClassifier } from '../../packages/proxy/src/interceptor/classifier.js';
import { parsePolicy } from '@resonance-proxy/shared';

const POLICY_YAML = `
version: "1.0"
organization: "test"
defaults:
  batchIntervalMinutes: 60
  defaultAction: batch
  defaultPriority: standard
  defaultRisk: medium
toolDomainMap:
  create_purchase_order: procurement
domains:
  procurement:
    rules:
      - name: "high-value"
        conditions:
          - field: financialExposure
            operator: gt
            value: 5000
        action: escalate
        priority: critical
        risk: high
        explanation: "High value purchase"
      - name: "low-value"
        conditions:
          - field: financialExposure
            operator: lte
            value: 5000
        action: auto_approve
        priority: low
        risk: low
        explanation: "Low value purchase"
  general:
    rules:
      - name: "catch-all"
        conditions: []
        action: batch
        priority: standard
        risk: low
        explanation: "Unclassified"
`;

describe('Classifier', () => {
  const policy = parsePolicy(POLICY_YAML);
  const classifier = createClassifier(policy);

  it('classifies high-value procurement as ESCALATE', () => {
    const result = classifier.classify('create_purchase_order', {
      financialExposure: 7500,
      vendor: 'Acme',
    });

    expect(result.action).toBe('ESCALATE');
    expect(result.priority).toBe('CRITICAL');
    expect(result.riskLevel).toBe('HIGH');
    expect(result.domain).toBe('procurement');
    expect(result.policyRef).toBe('procurement.high-value');
    expect(result.financialExposure).toBe(7500);
  });

  it('classifies low-value procurement as AUTO_APPROVE', () => {
    const result = classifier.classify('create_purchase_order', {
      financialExposure: 200,
    });

    expect(result.action).toBe('AUTO_APPROVE');
    expect(result.priority).toBe('LOW');
  });

  it('classifies unknown tools via general domain', () => {
    const result = classifier.classify('send_email', {});

    expect(result.action).toBe('BATCH');
    expect(result.domain).toBe('general');
  });

  it('builds summary from tool name and arguments', () => {
    const summary = classifier.buildSummary('create_purchase_order', {
      financialExposure: 7500,
      vendor: 'Acme Corp',
      description: 'Office supplies',
    });

    expect(summary.toolName).toBe('create_purchase_order');
    expect(summary.financialExposure).toBe(7500);
    expect(summary.vendor).toBe('Acme Corp');
    expect(typeof summary.summary).toBe('string');
    expect(summary.summary.length).toBeGreaterThan(0);
    expect(summary.domain).toBe('');
  });
});
