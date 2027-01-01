import { cn } from "@/lib/utils";
import { type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
  /** Subtle variant for inline/nested use; default renders centered in available space */
  variant?: "default" | "compact";
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  variant = "default",
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        variant === "default" ? "min-h-[280px] px-8 py-16" : "px-6 py-10",
        className,
      )}
    >
      {/* Icon container */}
      <div className="relative mb-5">
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-2xl bg-info/6 blur-xl scale-150"
        />
        <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-muted">
          <Icon
            className="h-6 w-6 text-muted-foreground"
            aria-hidden="true"
            strokeWidth={1.5}
          />
        </div>
      </div>

      {/* Text */}
      <h3 className={cn(
        "font-semibold text-foreground",
        variant === "default" ? "text-base" : "text-sm",
      )}>
        {title}
      </h3>
      <p className={cn(
        "mt-1.5 max-w-[320px] text-muted-foreground leading-relaxed",
        variant === "default" ? "text-sm" : "text-xs",
      )}>
        {description}
      </p>

      {/* Optional action */}
      {action && (
        <div className="mt-5">
          <Button
            size="sm"
            variant="outline"
            onClick={action.onClick}
          >
            {action.label}
          </Button>
        </div>
      )}
    </div>
  );
}
