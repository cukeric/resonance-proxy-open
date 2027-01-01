import { cn } from "@/lib/utils";
import { Clock, CheckCircle2, AlertTriangle, Activity } from "lucide-react";

interface StatsData {
  pending: number;
  autoApprovedToday: number;
  escalatedToday: number;
  totalToday: number;
}

/** Per-card accent descriptor using semantic token names only */
interface StatCardAccent {
  /** Tailwind class for the decorative bg glow blob */
  glow: string;
  /** Tailwind border class */
  border: string;
  /** Tailwind classes for the icon container */
  icon: string;
  /** Tailwind class for the value number */
  value: string;
  /** Optional dot color class (unused in StatCard but kept for symmetry) */
  dot?: string;
}

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ReactNode;
  accent: StatCardAccent;
  note?: string;
}

function StatCard({ label, value, icon, accent, note }: StatCardProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl p-5",
        "border bg-card backdrop-blur-sm",
        "transition-all duration-200 hover:bg-surface-raised",
        accent.border,
      )}
    >
      {/* Background glow — decorative */}
      <div
        aria-hidden="true"
        className={cn(
          "absolute -top-6 -right-6 h-24 w-24 rounded-full blur-2xl opacity-25",
          accent.glow,
        )}
      />

      {/* Top row */}
      <div className="relative flex items-start justify-between gap-2">
        <div
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-lg",
            "border bg-surface-inset",
            accent.icon,
          )}
        >
          {icon}
        </div>
      </div>

      {/* Value */}
      <div className="relative mt-4">
        <span
          className={cn("text-3xl font-semibold leading-none tabular-nums", accent.value)}
        >
          {value.toLocaleString()}
        </span>
      </div>

      {/* Label */}
      <div className="relative mt-2 flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground font-medium leading-tight">
          {label}
        </p>
        {note && (
          <span className="text-[10px] text-muted-foreground/70 shrink-0">
            {note}
          </span>
        )}
      </div>
    </div>
  );
}

function StatCardSkeleton() {
  return (
    <div className="rounded-xl border border-border bg-card p-5" aria-hidden="true">
      <div className="rp-shimmer h-8 w-8 rounded-lg" />
      <div className="mt-4 rp-shimmer h-8 w-16 rounded-md" />
      <div className="mt-2 rp-shimmer h-4 w-24 rounded-md" />
    </div>
  );
}

interface StatsCardsProps {
  data: StatsData | null;
  loading: boolean;
}

export function StatsCards({ data, loading }: StatsCardsProps) {
  if (loading || !data) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy="true" aria-label="Loading statistics">
        {Array.from({ length: 4 }).map((_, i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  const cards: StatCardProps[] = [
    {
      label: "Pending Review",
      value: data.pending,
      note: "needs action",
      icon: <Clock className="h-4 w-4" aria-hidden="true" />,
      accent: {
        glow: "bg-warning",
        border: "border-warning/20",
        icon: "border-warning/30 text-warning-foreground",
        value: data.pending > 0
          ? "text-warning-foreground"
          : "text-muted-foreground",
      },
    },
    {
      label: "Auto-approved Today",
      value: data.autoApprovedToday,
      icon: <CheckCircle2 className="h-4 w-4" aria-hidden="true" />,
      accent: {
        glow: "bg-success",
        border: "border-success/18",
        icon: "border-success/30 text-success-foreground",
        value: "text-success-foreground",
      },
    },
    {
      label: "Escalated Today",
      value: data.escalatedToday,
      icon: <AlertTriangle className="h-4 w-4" aria-hidden="true" />,
      accent: {
        glow: "bg-destructive",
        border: "border-destructive/20",
        icon: "border-destructive/30 text-destructive-badge-foreground",
        value: data.escalatedToday > 0
          ? "text-destructive-badge-foreground"
          : "text-muted-foreground",
      },
    },
    {
      label: "Total Decisions Today",
      value: data.totalToday,
      icon: <Activity className="h-4 w-4" aria-hidden="true" />,
      accent: {
        glow: "bg-info",
        border: "border-info/18",
        icon: "border-info/30 text-info",
        value: "text-card-foreground",
      },
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <StatCard key={card.label} {...card} />
      ))}
    </div>
  );
}
