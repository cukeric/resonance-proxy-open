import { cn } from "@/lib/utils";
import { formatRelativeTime } from "@/lib/utils";
import { ScrollText, Bot, User, ShieldCheck } from "lucide-react";
import { EmptyState } from "@/components/features/empty-state";
import { getEventTypeColor } from "@/lib/event-meta";

interface AuditEntry {
  id: string;
  eventType: string;
  actor: string;
  details: string;
  correlationId: string;
  createdAt: string;
}

/**
 * Label map for audit table — extends shared EVENT_TYPE_COLORS with audit-specific types.
 * Color classes are sourced via getEventTypeColor() from the shared lib/event-meta module.
 */
const EVENT_TYPE_LABELS: Record<string, string> = {
  DECISION_APPROVED:  "Approved",
  DECISION_REJECTED:  "Rejected",
  DECISION_DEFERRED:  "Deferred",
  AUTO_APPROVED:      "Auto-approved",
  POLICY_VIOLATION:   "Policy",
  BATCH_CREATED:      "Batch",
  PROXY_BLOCKED:      "Blocked",
};

function getAuditEventLabel(eventType: string): string {
  return EVENT_TYPE_LABELS[eventType] ?? eventType.replace(/_/g, " ").toLowerCase();
}

function actorIcon(actor: string) {
  if (actor === "system" || actor === "proxy") {
    return <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />;
  }
  if (actor.includes("agent")) {
    return <Bot className="h-3 w-3 shrink-0" aria-hidden="true" />;
  }
  return <User className="h-3 w-3 shrink-0" aria-hidden="true" />;
}

function formatAuditDetails(details: string, eventType: string): string {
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

function AuditRow({ entry, isFirst }: { entry: AuditEntry; isFirst: boolean }) {
  const colorClass = getEventTypeColor(entry.eventType);
  const label = getAuditEventLabel(entry.eventType);
  const date = new Date(entry.createdAt);

  return (
    <tr
      className={cn(
        "group transition-colors duration-100 hover:bg-accent/40",
        !isFirst && "border-t border-border/50",
      )}
    >
      {/* Event type */}
      <td className="px-4 py-3 whitespace-nowrap">
        <span
          className={cn(
            "inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-medium",
            colorClass,
          )}
        >
          {label}
        </span>
      </td>

      {/* Actor */}
      <td className="px-4 py-3">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          {actorIcon(entry.actor)}
          <span className="truncate max-w-[140px]">{entry.actor}</span>
        </div>
      </td>

      {/* Details */}
      <td className="px-4 py-3 max-w-[360px]">
        <p className="text-xs text-foreground leading-snug line-clamp-2">
          {formatAuditDetails(entry.details, entry.eventType)}
        </p>
        <p
          className="mt-0.5 font-mono text-[9px] text-muted-foreground/60 truncate"
          title={entry.correlationId}
        >
          {entry.correlationId ? `${entry.correlationId.slice(0, 16)}…` : "—"}
        </p>
      </td>

      {/* Timestamp */}
      <td className="px-4 py-3 whitespace-nowrap text-right">
        <time
          dateTime={date.toISOString()}
          title={date.toLocaleString()}
          className="text-xs text-muted-foreground"
        >
          {formatRelativeTime(date)}
        </time>
      </td>
    </tr>
  );
}

function AuditRowSkeleton({ isFirst }: { isFirst: boolean }) {
  return (
    <tr className={cn(!isFirst && "border-t border-border/50")} aria-hidden="true">
      <td className="px-4 py-3">
        <div className="rp-shimmer h-5 w-20 rounded-md" />
      </td>
      <td className="px-4 py-3">
        <div className="rp-shimmer h-4 w-28 rounded-md" />
      </td>
      <td className="px-4 py-3">
        <div className="rp-shimmer h-4 w-56 rounded-md" />
      </td>
      <td className="px-4 py-3">
        <div className="rp-shimmer h-4 w-16 rounded-md ml-auto" />
      </td>
    </tr>
  );
}

interface AuditTableProps {
  entries: AuditEntry[] | null;
  loading: boolean;
}

export function AuditTable({ entries, loading }: AuditTableProps) {
  if (!loading && (!entries || entries.length === 0)) {
    return (
      <EmptyState
        icon={ScrollText}
        title="No audit entries"
        description="Governance events — approvals, rejections, policy violations — will appear here."
      />
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px]" aria-label="Audit log entries">
          {/* Header */}
          <thead>
            <tr className="border-b border-border">
              <th
                scope="col"
                className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-widest text-muted-foreground"
              >
                Event
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-widest text-muted-foreground"
              >
                Actor
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-widest text-muted-foreground"
              >
                Details
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-right text-[10px] font-semibold uppercase tracking-widest text-muted-foreground"
              >
                When
              </th>
            </tr>
          </thead>

          <tbody>
            {loading
              ? Array.from({ length: 8 }).map((_, i) => (
                  <AuditRowSkeleton key={i} isFirst={i === 0} />
                ))
              : entries!.map((entry, idx) => (
                  <AuditRow key={entry.id} entry={entry} isFirst={idx === 0} />
                ))}
          </tbody>
        </table>
      </div>

      {/* Footer count */}
      {!loading && entries && entries.length > 0 && (
        <div className="border-t border-border/50 px-4 py-2.5 text-right">
          <span className="text-[10px] text-muted-foreground">
            {entries.length} event{entries.length !== 1 ? "s" : ""}
          </span>
        </div>
      )}
    </div>
  );
}
