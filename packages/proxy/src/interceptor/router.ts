import type { DecisionStatus } from '@resonance-proxy/shared';
import type { Classifier } from './classifier.js';
import type { BatchManager } from '../batch/manager.js';
import type { AuditWriter } from '../audit/writer.js';
import type { DecisionRepository } from '../repositories/types.js';

export interface RouteInput {
  toolName: string;
  args: Record<string, unknown>;
  agentId: string;
  orgId: string;
  correlationId: string;
}

export interface RouteResult {
  decisionId: string;
  correlationId: string;
  action: string;
  status: DecisionStatus;
  priority: string;
  explanation: string;
  policyRef: string;
  batchId: string | null;
}

interface RouterDeps {
  classifier: Classifier;
  decisionRepo: DecisionRepository;
  batchManager: BatchManager;
  auditWriter: AuditWriter;
}

const ACTION_STATUS_MAP: Record<string, DecisionStatus> = {
  AUTO_APPROVE: 'AUTO_APPROVED',
  BATCH: 'PENDING',
  ESCALATE: 'PENDING',
  BLOCK: 'BLOCKED',
};

export interface DecisionRouter {
  route(input: RouteInput): Promise<RouteResult>;
}

export function createDecisionRouter(deps: RouterDeps): DecisionRouter {
  const { classifier, decisionRepo, batchManager, auditWriter } = deps;

  return {
    async route(input: RouteInput): Promise<RouteResult> {
      const { toolName, args, agentId, orgId, correlationId } = input;

      // 1. Classify the tool call against governance policy
      const classification = classifier.classify(toolName, args);
      const summary = classifier.buildSummary(toolName, args);

      // 2. Determine lifecycle status and whether the decision is terminal
      const status = ACTION_STATUS_MAP[classification.action] ?? 'PENDING';
      const isTerminal = status === 'AUTO_APPROVED' || status === 'BLOCKED';
      const resolvedAt = isTerminal ? new Date() : null;

      // 3. Assign to a batch window for BATCH and ESCALATE actions
      let batchId: string | null = null;
      if (classification.action === 'BATCH' || classification.action === 'ESCALATE') {
        const batch = await batchManager.findOrCreateBatch(orgId, classification.domain);
        batchId = batch.id;
      }

      // 4. Persist the decision record
      const decision = await decisionRepo.create({
        correlationId,
        agentId,
        orgId,
        domain: classification.domain,
        priority: classification.priority,
        riskLevel: classification.riskLevel,
        financialExposure: classification.financialExposure,
        action: classification.action,
        policyRef: classification.policyRef,
        explanation: classification.explanation,
        regulatoryRefs: classification.regulatoryRefs,
        toolName: summary.toolName,
        summary: summary.summary,
        vendor: summary.vendor,
        status,
        batchId,
        resolvedAt,
      });

      // 5. Write audit log — always emit decision.created, add batch.assigned when applicable
      await auditWriter.decisionCreated({
        correlationId,
        agentId,
        toolName,
        action: classification.action,
        policyRef: classification.policyRef,
      });

      if (batchId !== null) {
        await auditWriter.batchAssigned({
          correlationId,
          batchId,
          decisionId: decision.id,
        });
      }

      return {
        decisionId: decision.id,
        correlationId: decision.correlationId,
        action: classification.action,
        status,
        priority: classification.priority,
        explanation: classification.explanation,
        policyRef: classification.policyRef,
        batchId,
      };
    },
  };
}
