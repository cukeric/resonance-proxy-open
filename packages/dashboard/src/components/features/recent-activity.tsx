import { cn } from "@/lib/utils";
import { formatRelativeTime } from "@/lib/utils";
import { Activity } from "lucide-react";
import { EmptyState } from "@/components/features/empty-state";
import { getEventMeta } from "@/lib/event-meta";

interface AuditEntry {
  id: string;
  eventType: string;
  actor: string;
  details: string;
  correlationId: string;
  createdAt: string;
}

function formatDetails(details: string, eventType: string): string {
  try {
    const parsed = JSON.parse(details);
    if (parsed.action === "APPROVED" || parsed.action === "REJECTED" || parsed.action === "DEFERRED") {
      const note = parsed.note ? ` — "${parsed.note}"` : "";
      return `Decision ${parsed.action.toLowerCase()}${note}`;
    }
    if (parsed.toolName) {
      const vendor = parsed.vendor ? ` from ${parsed.vendor}` : "";
      const amount = parsed.financialExposure ? ` ($${Number(parsed.financialExposure).toLocaleString()})` : "";
      return `${parsed.action?.toLowerCase() ?? "processed"}: ${parsed.toolName}${vendor}${amount}`;
    }
    if (parsed.agentName) {
      return `${parsed.agentName} connected (${parsed.agentType})`;
    }
    if (parsed.batchId) {
      return `Batch ${parsed.status?.toLowerCase() ?? "updated"}`;
    }
    return eventType.replace(/_/g, " ").toLowerCase();
  } catch {
    return details || eventType.replace(/_/g, " ").toLowerCase();
  }
}

function ActivityRow({ entry }: { entry: AuditEntry }) {
  const meta = getEventMeta(entry.eventType);
  const date = new Date(entry.createdAt);
  const summary = formatDetails(entry.details, entry.eventType);

  return (
    <div className="group flex items-start gap-3 px-4 py-3 rounded-lg hover:bg-accent/40 transition-colors duration-100">
      {/* Event type icon badge */}
      <span
        className={cn(
          "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border",
          meta.colorClass,
        )}
      >
        {meta.icon}
      </span>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2 flex-wrap">
          <span className="text-sm font-medium text-foreground leading-snug truncate">
            {summary}
          </span>
        </div>
        <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
          <span className="truncate">{entry.actor}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0" title={date.toISOString()}>
            {formatRelativeTime(date)}
          </span>
        </div>
      </div>
    </div>
  );
}

function ActivitySkeleton() {
  return (
    <div className="flex items-start gap-3 px-4 py-3" aria-hidden="true">
      <div className="mt-0.5 rp-shimmer h-6 w-6 rounded-md shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="rp-shimmer h-4 w-3/4 rounded-md" />
        <div className="rp-shimmer h-3 w-1/2 rounded-md" />
      </div>
    </div>
  );
}

interface RecentActivityProps {
  entries: AuditEntry[] | null;
  loading: boolean;
}

export function RecentActivity({ entries, loading }: RecentActivityProps) {
  return (
    <section aria-labelledby="recent-activity-heading">
      <div className="mb-4 flex items-center justify-between">
        <h2
          id="recent-activity-heading"
          className="text-sm font-semibold text-foreground uppercase tracking-wider"
        >
          Recent Activity
        </h2>
        {!loading && entries && entries.length > 0 && (
          <span className="text-xs text-muted-foreground">
            {entries.length} event{entries.length !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {loading ? (
          <ul aria-busy="true" aria-label="Loading recent activity">
            {Array.from({ length: 5 }).map((_, i) => (
              <ActivitySkeleton key={i} />
            ))}
          </ul>
        ) : !entries || entries.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="No activity yet"
            description="Agent decisions and governance actions will appear here."
            variant="compact"
          />
        ) : (
          <ul>
            {entries.map((entry, idx) => (
              <li key={entry.id} className={cn(idx !== 0 && "border-t border-border/50")}>
                <ActivityRow entry={entry} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
