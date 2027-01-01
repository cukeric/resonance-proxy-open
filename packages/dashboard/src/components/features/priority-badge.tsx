import { cn } from "@/lib/utils";

// ── Priority ──────────────────────────────────────────────────────
type Priority = "CRITICAL" | "HIGH" | "STANDARD" | "LOW";

const PRIORITY_STYLES: Record<Priority, string> = {
  CRITICAL:
    "bg-destructive/10 border-destructive/30 text-destructive-badge-foreground",
  HIGH:
    "bg-warning/10 border-warning/30 text-warning-foreground",
  STANDARD:
    "bg-info/10 border-info/25 text-info",
  LOW:
    "bg-muted/60 border-border text-muted-foreground",
};

const PRIORITY_DOT: Record<Priority, string> = {
  CRITICAL: "bg-risk-critical shadow-[0_0_6px_var(--color-risk-critical)]",
  HIGH:     "bg-risk-high  shadow-[0_0_6px_var(--color-risk-high)]",
  STANDARD: "bg-info",
  LOW:      "bg-muted-foreground",
};

function isPriority(v: string): v is Priority {
  return ["CRITICAL", "HIGH", "STANDARD", "LOW"].includes(v);
}

// ── Status ────────────────────────────────────────────────────────
type Status =
  | "PENDING"
  | "APPROVED"
  | "AUTO_APPROVED"
  | "REJECTED"
  | "BLOCKED"
  | "DEFERRED";

const STATUS_STYLES: Record<Status, string> = {
  PENDING:
    "bg-warning/10 border-warning/30 text-warning-foreground",
  APPROVED:
    "bg-success/10 border-success/30 text-success-foreground",
  AUTO_APPROVED:
    "bg-muted/60 border-border text-muted-foreground",
  REJECTED:
    "bg-destructive/10 border-destructive/30 text-destructive-badge-foreground",
  BLOCKED:
    "bg-destructive/15 border-destructive/35 text-destructive-badge-foreground",
  DEFERRED:
    "bg-info/10 border-info/25 text-info",
};

const STATUS_LABEL: Record<Status, string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  AUTO_APPROVED: "Auto-approved",
  REJECTED: "Rejected",
  BLOCKED: "Blocked",
  DEFERRED: "Deferred",
};

function isStatus(v: string): v is Status {
  return ["PENDING", "APPROVED", "AUTO_APPROVED", "REJECTED", "BLOCKED", "DEFERRED"].includes(v);
}

// ── Base badge shell ──────────────────────────────────────────────
const BASE =
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-none whitespace-nowrap";

// ── Exports ───────────────────────────────────────────────────────
interface PriorityBadgeProps {
  priority: string;
  className?: string;
}

export function PriorityBadge({ priority, className }: PriorityBadgeProps) {
  const key = priority.toUpperCase();
  const style = isPriority(key) ? PRIORITY_STYLES[key] : PRIORITY_STYLES.LOW;
  const dot   = isPriority(key) ? PRIORITY_DOT[key]   : PRIORITY_DOT.LOW;

  return (
    <span className={cn(BASE, style, className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", dot)} aria-hidden="true" />
      {key.charAt(0) + key.slice(1).toLowerCase()}
    </span>
  );
}

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const key = status.toUpperCase();
  const style = isStatus(key) ? STATUS_STYLES[key] : STATUS_STYLES.PENDING;
  const label = isStatus(key) ? STATUS_LABEL[key] : key;

  return (
    <span className={cn(BASE, style, className)}>
      {label}
    </span>
  );
}
