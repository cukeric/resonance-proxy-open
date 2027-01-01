import Link from "next/link";
import { cn } from "@/lib/utils";
import { formatRelativeTime } from "@/lib/utils";
import {
  Layers,
  ChevronRight,
  AlertTriangle,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { EmptyState } from "@/components/features/empty-state";

interface Batch {
  id: string;
  domain: string | null;
  windowStart: string;
  windowEnd: string;
  status: string;
  decisionCount: number;
  pendingCount: number;
  criticalCount: number;
}

function BatchCard({ batch }: { batch: Batch }) {
  const windowStart = new Date(batch.windowStart);
  const hasCritical = batch.criticalCount > 0;
  const hasPending = batch.pendingCount > 0;
  const isComplete = batch.status === "COMPLETED" || batch.pendingCount === 0;

  return (
    <Link
      href={`/batches/${batch.id}`}
      className={cn(
        "group relative flex items-center gap-4 rounded-xl px-5 py-4 transition-all duration-150",
        "border bg-card hover:bg-surface-raised",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        hasCritical
          ? "border-destructive/25 hover:border-destructive/40"
          : hasPending
          ? "border-border hover:border-info/25"
          : "border-border hover:border-border",
      )}
    >
      {/* Critical indicator stripe */}
      {hasCritical && (
        <span
          aria-hidden="true"
          className="absolute left-0 top-1/2 -translate-y-1/2 h-8 w-0.5 rounded-full bg-destructive/70"
        />
      )}

      {/* Domain icon */}
      <div
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border",
          "transition-colors duration-150",
          hasCritical
            ? "border-destructive/30 bg-destructive/10 text-destructive-badge-foreground"
            : "border-border bg-surface-inset text-muted-foreground",
        )}
      >
        <Layers className="h-4 w-4" aria-hidden="true" strokeWidth={1.75} />
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-semibold text-card-foreground">
            {batch.domain ?? "General"}
          </span>
          {/* Status pill */}
          {isComplete ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-success/25 bg-success/10 px-2 py-0.5 text-[10px] font-medium text-success-foreground">
              <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
              Complete
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-warning/25 bg-warning/10 px-2 py-0.5 text-[10px] font-medium text-warning-foreground">
              <Clock className="h-2.5 w-2.5" aria-hidden="true" />
              Open
            </span>
          )}
        </div>

        {/* Meta row */}
        <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
          <span title={windowStart.toISOString()}>
            {formatRelativeTime(windowStart)}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {batch.decisionCount} decision{batch.decisionCount !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* Right stats */}
      <div className="flex shrink-0 items-center gap-3">
        {hasCritical && (
          <div className="flex items-center gap-1.5 text-xs font-medium text-destructive-badge-foreground">
            <AlertTriangle className="h-3.5 w-3.5 text-risk-critical" aria-hidden="true" />
            <span>{batch.criticalCount}</span>
          </div>
        )}

        {hasPending && (
          <div className="flex items-center gap-1">
            <span className="text-sm font-semibold text-card-foreground tabular-nums">
              {batch.pendingCount}
            </span>
            <span className="text-xs text-muted-foreground">pending</span>
          </div>
        )}

        <ChevronRight
          className="h-4 w-4 text-muted-foreground/60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-muted-foreground"
          aria-hidden="true"
        />
      </div>
    </Link>
  );
}

function BatchCardSkeleton() {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-border bg-card px-5 py-4" aria-hidden="true">
      <div className="rp-shimmer h-10 w-10 rounded-lg shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="rp-shimmer h-4 w-32 rounded-md" />
        <div className="rp-shimmer h-3 w-48 rounded-md" />
      </div>
      <div className="rp-shimmer h-4 w-16 rounded-md" />
    </div>
  );
}

interface BatchListProps {
  batches: Batch[] | null;
  loading: boolean;
}

export function BatchList({ batches, loading }: BatchListProps) {
  if (loading) {
    return (
      <div className="space-y-2" aria-busy="true" aria-label="Loading batches">
        {Array.from({ length: 4 }).map((_, i) => (
          <BatchCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (!batches || batches.length === 0) {
    return (
      <EmptyState
        icon={Layers}
        title="No batches yet"
        description="Agent decision batches will appear here when the proxy starts clustering outputs."
      />
    );
  }

  // Sort: open/pending first, then by recency
  const sorted = [...batches].sort((a, b) => {
    if (a.pendingCount > 0 && b.pendingCount === 0) return -1;
    if (a.pendingCount === 0 && b.pendingCount > 0) return 1;
    if (a.criticalCount > 0 && b.criticalCount === 0) return -1;
    if (a.criticalCount === 0 && b.criticalCount > 0) return 1;
    return new Date(b.windowStart).getTime() - new Date(a.windowStart).getTime();
  });

  return (
    <ul className="space-y-2" aria-label="Decision batches">
      {sorted.map((batch) => (
        <li key={batch.id}>
          <BatchCard batch={batch} />
        </li>
      ))}
    </ul>
  );
}
