"use client";

import { cn } from "@/lib/utils";
import { DecisionCard } from "@/components/features/decision-card";
import { EmptyState } from "@/components/features/empty-state";
import { StatusBadge } from "@/components/features/priority-badge";
import { Layers, Clock, CheckCircle2, AlertTriangle } from "lucide-react";

interface Review {
  id: string;
  action: string;
  note: string | null;
  createdAt: string;
  user: { name: string | null };
}

interface Decision {
  id: string;
  toolName: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  args: any;
  status: string;
  priority: string;
  risk: string;
  domain: string | null;
  explanation: string | null;
  correlationId: string;
  version: number;
  agent: { name: string; agentType: string | null };
  reviews: Review[];
}

interface BatchData {
  id: string;
  domain: string | null;
  windowStart: string;
  windowEnd: string;
  status: string;
  decisions: Decision[];
}

function BatchDetailSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading batch details">
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="rounded-xl border border-border bg-card p-4"
          aria-hidden="true"
        >
          <div className="flex items-center gap-3">
            <div className="rp-shimmer h-7 w-7 rounded-lg shrink-0" />
            <div className="flex-1 space-y-1.5">
              <div className="rp-shimmer h-4 w-40 rounded-md" />
              <div className="rp-shimmer h-3 w-28 rounded-md" />
            </div>
            <div className="flex gap-2">
              <div className="rp-shimmer h-5 w-16 rounded-full" />
              <div className="rp-shimmer h-5 w-16 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

interface BatchDetailProps {
  batch: BatchData | null;
  loading: boolean;
  onReviewed: () => void;
}

export function BatchDetail({ batch, loading, onReviewed }: BatchDetailProps) {
  if (loading || !batch) {
    return <BatchDetailSkeleton />;
  }

  const pendingDecisions = batch.decisions.filter((d) => d.status === "PENDING");
  const reviewedDecisions = batch.decisions.filter((d) => d.status !== "PENDING");
  const criticalCount = batch.decisions.filter((d) => d.priority === "CRITICAL").length;

  const windowStart = new Date(batch.windowStart);
  const windowEnd = new Date(batch.windowEnd);

  if (batch.decisions.length === 0) {
    return (
      <EmptyState
        icon={Layers}
        title="No decisions in this batch"
        description="This batch window contains no agent decisions to review."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Batch meta bar */}
      <div className={cn(
        "flex flex-wrap items-center gap-4 rounded-xl border px-5 py-4",
        "bg-card border-border",
      )}>
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-muted-foreground" aria-hidden="true" strokeWidth={1.75} />
          <span className="text-sm font-semibold text-card-foreground">
            {batch.domain ?? "General"}
          </span>
          <StatusBadge status={batch.status} />
        </div>

        <div className="flex items-center gap-4 text-xs text-muted-foreground ml-auto flex-wrap">
          {criticalCount > 0 && (
            <span className="flex items-center gap-1.5 text-destructive-badge-foreground">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              {criticalCount} critical
            </span>
          )}
          {pendingDecisions.length > 0 && (
            <span className="flex items-center gap-1.5 text-warning-foreground">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {pendingDecisions.length} pending
            </span>
          )}
          {reviewedDecisions.length > 0 && (
            <span className="flex items-center gap-1.5 text-success-foreground">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {reviewedDecisions.length} reviewed
            </span>
          )}
          <span className="text-muted-foreground/60">
            {windowStart.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            {" – "}
            {windowEnd.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </span>
        </div>
      </div>

      {/* Pending decisions — shown first */}
      {pendingDecisions.length > 0 && (
        <section aria-labelledby="pending-decisions-heading">
          <h2
            id="pending-decisions-heading"
            className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground"
          >
            <span className="h-px flex-1 bg-border/50" aria-hidden="true" />
            Awaiting Review ({pendingDecisions.length})
            <span className="h-px flex-1 bg-border/50" aria-hidden="true" />
          </h2>
          <ul className="space-y-2">
            {pendingDecisions
              .sort((a, b) => {
                const prio = ["CRITICAL", "HIGH", "STANDARD", "LOW"];
                return prio.indexOf(a.priority) - prio.indexOf(b.priority);
              })
              .map((decision) => (
                <li key={decision.id}>
                  <DecisionCard decision={decision} onReviewed={onReviewed} />
                </li>
              ))}
          </ul>
        </section>
      )}

      {/* Reviewed decisions */}
      {reviewedDecisions.length > 0 && (
        <section aria-labelledby="reviewed-decisions-heading">
          <h2
            id="reviewed-decisions-heading"
            className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground/70"
          >
            <span className="h-px flex-1 bg-border/40" aria-hidden="true" />
            Reviewed ({reviewedDecisions.length})
            <span className="h-px flex-1 bg-border/40" aria-hidden="true" />
          </h2>
          <ul className="space-y-2 opacity-70">
            {reviewedDecisions.map((decision) => (
              <li key={decision.id}>
                <DecisionCard decision={decision} onReviewed={onReviewed} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
