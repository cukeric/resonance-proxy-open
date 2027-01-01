"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Layers,
  ScrollText,
  ShieldCheck,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  {
    label: "Overview",
    href: "/overview",
    icon: LayoutDashboard,
  },
  {
    label: "Batches",
    href: "/batches",
    icon: Layers,
  },
  {
    label: "Audit Log",
    href: "/audit",
    icon: ScrollText,
  },
] as const;

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      aria-label="Main navigation"
      className={cn(
        "fixed inset-y-0 left-0 z-30 flex w-60 flex-col",
        "border-r border-sidebar-border",
        "bg-sidebar",
        "backdrop-blur-xl",
      )}
    >
      {/* Brand header */}
      <div className="flex h-16 shrink-0 items-center gap-3 px-5 border-b border-sidebar-border">
        <div className="relative flex h-8 w-8 items-center justify-center">
          <div className="absolute inset-0 rounded-lg bg-sidebar-primary/10 blur-sm" />
          <div className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-sidebar-primary/30 bg-sidebar">
            <ShieldCheck
              className="h-4 w-4 text-sidebar-primary"
              aria-hidden="true"
            />
          </div>
        </div>
        <div className="min-w-0">
          <p className="text-[20px] font-semibold text-sidebar-foreground leading-none truncate">
            Resonance
          </p>
          <p className="mt-0.5 text-[10px] text-muted-foreground font-medium uppercase tracking-widest leading-none">
            Proxy
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        <p className="mb-2 px-3 text-[9px] font-semibold uppercase tracking-widest text-muted-foreground">
          Workspace
        </p>

        {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
          const isActive =
            pathname === href || pathname.startsWith(`${href}/`);

          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium",
                "transition-all duration-150",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isActive
                  ? [
                      "bg-sidebar-accent text-sidebar-accent-foreground",
                      "border border-sidebar-primary/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]",
                    ]
                  : [
                      "text-muted-foreground border border-transparent",
                      "hover:bg-accent/50 hover:text-accent-foreground",
                    ],
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0 transition-colors",
                  isActive
                    ? "text-sidebar-primary"
                    : "text-muted-foreground group-hover:text-foreground",
                )}
                aria-hidden="true"
                strokeWidth={isActive ? 2 : 1.75}
              />
              <span className="flex-1">{label}</span>
              {isActive && (
                <ChevronRight
                  className="h-3 w-3 text-sidebar-primary/70"
                  aria-hidden="true"
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom system status */}
      <div className="shrink-0 border-t border-sidebar-border px-5 py-4">
        <div className="flex items-center gap-2">
          <span
            className="h-1.5 w-1.5 rounded-full bg-success shadow-[0_0_6px_var(--color-success)]"
            aria-hidden="true"
          />
          <span className="text-[10px] text-muted-foreground">
            Proxy active
          </span>
        </div>
      </div>
    </aside>
  );
}
