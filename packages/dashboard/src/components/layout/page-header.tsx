import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  description,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div className={cn("flex items-start justify-between gap-4 mb-8", className)}>
      <div className="min-w-0">
        {/* Eyebrow accent line */}
        <div className="mb-2 flex items-center gap-2">
          <span
            className="h-px w-6 bg-gradient-to-r from-info/60 to-transparent"
            aria-hidden="true"
          />
          <span className="text-[10px] font-semibold uppercase tracking-widest text-info/80">
            {title}
          </span>
        </div>

        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {title}
        </h1>

        {description && (
          <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex shrink-0 items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}
