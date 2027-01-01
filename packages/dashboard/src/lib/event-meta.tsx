/**
 * Shared event type color mappings used by both RecentActivity and AuditTable.
 * Centralising here satisfies Sprint Contract E9: no duplication across files.
 * All classes reference semantic tokens defined in globals.css — zero hardcoded oklch.
 */

import { UserCheck, XCircle, Clock, Bot, ShieldAlert, Activity } from "lucide-react";

export interface EventMetaEntry {
  icon: React.ReactNode;
  /** Tailwind utility classes for icon badge / pill coloring */
  colorClass: string;
  label: string;
}

export const EVENT_TYPE_COLORS: Record<string, string> = {
  DECISION_APPROVED:
    "text-success-foreground border-success/25 bg-success/10",
  DECISION_REJECTED:
    "text-destructive-badge-foreground border-destructive/30 bg-destructive/10",
  DECISION_DEFERRED:
    "text-info border-info/25 bg-info/10",
  AUTO_APPROVED:
    "text-muted-foreground border-border bg-muted/60",
  POLICY_VIOLATION:
    "text-warning-foreground border-warning/25 bg-warning/10",
  BATCH_CREATED:
    "text-info border-info/25 bg-info/10",
  PROXY_BLOCKED:
    "text-destructive-badge-foreground border-destructive/30 bg-destructive/10",
};

export const DEFAULT_EVENT_COLOR =
  "text-muted-foreground border-border/60 bg-muted/40";

export const EVENT_META: Record<string, EventMetaEntry> = {
  DECISION_APPROVED: {
    icon: <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />,
    colorClass: EVENT_TYPE_COLORS.DECISION_APPROVED,
    label: "Approved",
  },
  DECISION_REJECTED: {
    icon: <XCircle className="h-3.5 w-3.5" aria-hidden="true" />,
    colorClass: EVENT_TYPE_COLORS.DECISION_REJECTED,
    label: "Rejected",
  },
  DECISION_DEFERRED: {
    icon: <Clock className="h-3.5 w-3.5" aria-hidden="true" />,
    colorClass: EVENT_TYPE_COLORS.DECISION_DEFERRED,
    label: "Deferred",
  },
  AUTO_APPROVED: {
    icon: <Bot className="h-3.5 w-3.5" aria-hidden="true" />,
    colorClass: EVENT_TYPE_COLORS.AUTO_APPROVED,
    label: "Auto-approved",
  },
  POLICY_VIOLATION: {
    icon: <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />,
    colorClass: EVENT_TYPE_COLORS.POLICY_VIOLATION,
    label: "Policy",
  },
};

export function getEventMeta(eventType: string): EventMetaEntry {
  return (
    EVENT_META[eventType] ?? {
      icon: <Activity className="h-3.5 w-3.5" aria-hidden="true" />,
      colorClass: DEFAULT_EVENT_COLOR,
      label: eventType.replace(/_/g, " ").toLowerCase(),
    }
  );
}

export function getEventTypeColor(eventType: string): string {
  return EVENT_TYPE_COLORS[eventType] ?? DEFAULT_EVENT_COLOR;
}
