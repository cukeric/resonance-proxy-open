"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { CheckCircle2, XCircle, Clock, ChevronDown, ChevronUp, Loader2 } from "lucide-react";

interface ReviewActionsProps {
  decisionId: string;
  currentStatus: string;
  onReviewed: () => void;
}

export function ReviewActions({
  decisionId,
  currentStatus,
  onReviewed,
}: ReviewActionsProps) {
  const [isPending, startTransition] = useTransition();
  const [showNote, setShowNote] = useState(false);
  const [note, setNote] = useState("");
  const [pendingAction, setPendingAction] = useState<"APPROVED" | "REJECTED" | "DEFERRED" | null>(null);

  const isReviewed = ["APPROVED", "AUTO_APPROVED", "REJECTED", "BLOCKED", "DEFERRED"].includes(
    currentStatus.toUpperCase(),
  );

  async function submitReview(action: "APPROVED" | "REJECTED" | "DEFERRED") {
    setPendingAction(action);

    startTransition(async () => {
      try {
        const res = await fetch(`/api/decisions/${decisionId}/review`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, note: note.trim() || undefined }),
        });

        if (res.status === 409) {
          toast.error("Decision was modified by another reviewer", {
            description: "Refresh to see the latest state.",
          });
          onReviewed();
          return;
        }

        if (!res.ok) {
          toast.error("Review failed", {
            description: "An unexpected error occurred. Please try again.",
          });
          return;
        }

        const actionLabels: Record<string, string> = {
          APPROVED: "Approved",
          REJECTED: "Rejected",
          DEFERRED: "Deferred",
        };

        toast.success(`Decision ${actionLabels[action] ?? action}`, {
          description: note.trim() ? `Note: ${note.trim()}` : undefined,
        });

        setNote("");
        setShowNote(false);
        onReviewed();
      } finally {
        setPendingAction(null);
      }
    });
  }

  if (isReviewed) {
    return (
      <p className="text-xs text-muted-foreground italic">
        Reviewed
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {/* Action buttons */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Approve */}
        <button
          onClick={() => void submitReview("APPROVED")}
          disabled={isPending}
          aria-label="Approve this decision"
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium",
            "border-success/35 bg-success/10 text-success-foreground",
            "hover:border-success/60 hover:bg-success/20",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            "transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed",
          )}
        >
          {isPending && pendingAction === "APPROVED"
            ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            : <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          }
          Approve
        </button>

        {/* Reject */}
        <button
          onClick={() => void submitReview("REJECTED")}
          disabled={isPending}
          aria-label="Reject this decision"
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium",
            "border-destructive/35 bg-destructive/10 text-destructive-badge-foreground",
            "hover:border-destructive/60 hover:bg-destructive/20",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            "transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed",
          )}
        >
          {isPending && pendingAction === "REJECTED"
            ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            : <XCircle className="h-3 w-3" aria-hidden="true" />
          }
          Reject
        </button>

        {/* Defer */}
        <button
          onClick={() => void submitReview("DEFERRED")}
          disabled={isPending}
          aria-label="Defer this decision"
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium",
            "border-info/35 bg-info/10 text-info",
            "hover:border-info/60 hover:bg-info/20",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            "transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed",
          )}
        >
          {isPending && pendingAction === "DEFERRED"
            ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            : <Clock className="h-3 w-3" aria-hidden="true" />
          }
          Defer
        </button>

        {/* Toggle note */}
        <button
          type="button"
          onClick={() => setShowNote((v) => !v)}
          disabled={isPending}
          aria-label={showNote ? "Hide note field" : "Add a note"}
          aria-expanded={showNote}
          className={cn(
            "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs",
            "border-border bg-transparent text-muted-foreground",
            "hover:border-border hover:text-foreground",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            "transition-all duration-150 disabled:opacity-50",
            showNote && "border-info/30 text-info",
          )}
        >
          {showNote
            ? <ChevronUp className="h-3 w-3" aria-hidden="true" />
            : <ChevronDown className="h-3 w-3" aria-hidden="true" />
          }
          Note
        </button>
      </div>

      {/* Note textarea */}
      {showNote && (
        <div>
          <label
            htmlFor={`note-${decisionId}`}
            className="sr-only"
          >
            Review note for decision {decisionId}
          </label>
          <textarea
            id={`note-${decisionId}`}
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional note for the audit log…"
            maxLength={500}
            disabled={isPending}
            className={cn(
              "w-full resize-none rounded-lg border px-3 py-2 text-xs leading-relaxed",
              "border-border bg-surface-inset",
              "text-foreground placeholder:text-muted-foreground/60",
              "focus:outline-none focus:border-ring focus:ring-1 focus:ring-ring/30",
              "transition-colors duration-150 disabled:opacity-50",
            )}
          />
        </div>
      )}
    </div>
  );
}
