"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { PriorityBadge, StatusBadge } from "@/components/features/priority-badge";
import { ReviewActions } from "@/components/features/review-actions";
import { ChevronDown, Bot, Wrench, FileText, User } from "lucide-react";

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

interface DecisionCardProps {
  decision: Decision;
  onReviewed: () => void;
}

function ArgsSummary({ args }: { args: unknown }) {
  if (!args || typeof args !== "object") {
    return <span className="text-muted-foreground">—</span>;
  }

  const entries = Object.entries(args as Record<string, unknown>).slice(0, 4);

  return (
    <dl className="flex flex-col gap-1">
      {entries.map(([key, val]) => (
        <div key={key} className="flex items-baseline gap-2 min-w-0">
          <dt className="shrink-0 text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
            {key}
          </dt>
          <dd className="truncate text-xs text-foreground">
            {typeof val === "object" ? JSON.stringify(val) : String(val)}
          </dd>
        </div>
      ))}
      {Object.keys(args as Record<string, unknown>).length > 4 && (
        <span className="text-[10px] text-muted-foreground/70">
          +{Object.keys(args as Record<string, unknown>).length - 4} more params
        </span>
      )}
    </dl>
  );
}

const RISK_STYLES: Record<string, string> = {
  CRITICAL: "text-destructive-badge-foreground border-destructive/25 bg-destructive/10",
  HIGH:     "text-warning-foreground border-warning/25 bg-warning/10",
  MEDIUM:   "text-info border-info/25 bg-info/10",
  LOW:      "text-muted-foreground border-border bg-muted/60",
};

export function DecisionCard({ decision, onReviewed }: DecisionCardProps) {
  const [expanded, setExpanded] = useState(
    decision.status === "PENDING" && decision.priority === "CRITICAL",
  );

  const isPending = decision.status === "PENDING";
  const isCritical = decision.priority === "CRITICAL";
  const riskStyle = RISK_STYLES[decision.risk?.toUpperCase()] ?? RISK_STYLES.LOW;

  return (
    <div
      className={cn(
        "rounded-xl border transition-all duration-200",
        isCritical && isPending
          ? "border-destructive/30 bg-card"
          : "border-border bg-card",
      )}
    >
      {/* Card header — always visible */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        aria-controls={`decision-body-${decision.id}`}
        className={cn(
          "w-full flex items-center gap-3 px-4 py-3.5 text-left rounded-xl",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
          "transition-colors duration-150",
          expanded ? "rounded-b-none" : "",
          "hover:bg-accent/30",
        )}
      >
        {/* Priority indicator */}
        {isCritical && isPending && (
          <span
            aria-hidden="true"
            className="h-4 w-0.5 rounded-full bg-destructive/80 shrink-0"
          />
        )}

        {/* Tool icon */}
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-inset">
          <Wrench className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" strokeWidth={1.75} />
        </span>

        {/* Tool name + agent */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-card-foreground truncate">
              {decision.toolName}
            </span>
            {decision.domain && (
              <span className="text-[10px] text-muted-foreground bg-muted/60 border border-border/60 px-1.5 py-0.5 rounded-md">
                {decision.domain}
              </span>
            )}
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Bot className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{decision.agent.name}</span>
          </div>
        </div>

        {/* Badges */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
          <PriorityBadge priority={decision.priority} />
          <StatusBadge status={decision.status} />
        </div>

        {/* Expand chevron */}
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-muted-foreground/60 transition-transform duration-200",
            expanded && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>

      {/* Expanded body */}
      {expanded && (
        <div
          id={`decision-body-${decision.id}`}
          className="border-t border-border/60 px-4 py-4 space-y-4"
        >
          {/* Args + explanation grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Arguments */}
            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                <Wrench className="h-3 w-3" aria-hidden="true" />
                Arguments
              </h3>
              <div className="rounded-lg border border-border/60 bg-surface-inset px-3 py-2.5">
                <ArgsSummary args={decision.args} />
              </div>
            </div>

            {/* Explanation */}
            {decision.explanation && (
              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                  <FileText className="h-3 w-3" aria-hidden="true" />
                  Governance Note
                </h3>
                <div className="rounded-lg border border-border/60 bg-surface-inset px-3 py-2.5">
                  <p className="text-xs text-foreground/80 leading-relaxed">
                    {decision.explanation}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Risk + meta row */}
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-muted-foreground uppercase tracking-wide font-medium">
                Risk
              </span>
              <span
                className={cn(
                  "inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-medium",
                  riskStyle,
                )}
              >
                {decision.risk}
              </span>
            </div>

            <span
              className="text-[10px] font-mono text-muted-foreground/60 truncate max-w-[200px]"
              title={decision.correlationId}
            >
              {decision.correlationId.slice(0, 12)}…
            </span>
          </div>

          {/* Prior reviews */}
          {decision.reviews.length > 0 && (
            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                <User className="h-3 w-3" aria-hidden="true" />
                Review History
              </h3>
              <ul className="space-y-1.5">
                {decision.reviews.map((r) => (
                  <li
                    key={r.id}
                    className="flex items-start gap-2 rounded-lg border border-border/50 bg-surface-inset px-3 py-2"
                  >
                    <StatusBadge status={r.action} />
                    <span className="text-xs text-muted-foreground flex-1 min-w-0">
                      {r.user.name ?? "Reviewer"}
                      {r.note && (
                        <span className="ml-1.5 text-muted-foreground/70 italic">
                          "{r.note}"
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Review actions */}
          {isPending && (
            <div className="border-t border-border/50 pt-4">
              <ReviewActions
                decisionId={decision.id}
                currentStatus={decision.status}
                onReviewed={onReviewed}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
