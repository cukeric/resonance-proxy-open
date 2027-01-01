"use client";

import { useTheme } from "next-themes";
import { signOut } from "next-auth/react";
import { Moon, Sun, LogOut, User, ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface HeaderProps {
  userName: string | null | undefined;
  userRole: string | null | undefined;
}

export function Header({ userName, userRole }: HeaderProps) {
  const { theme, setTheme } = useTheme();

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-20 flex h-16 items-center justify-end px-5 gap-3",
        "ml-60",
        "border-b border-border",
        "bg-background/90 backdrop-blur-xl",
      )}
    >
      {/* Theme toggle */}
      <button
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        className={cn(
          "flex h-8 w-8 items-center justify-center rounded-lg",
          "border border-border",
          "bg-secondary text-muted-foreground",
          "hover:bg-accent hover:text-accent-foreground",
          "transition-all duration-150",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        )}
      >
        {theme === "dark"
          ? <Sun className="h-3.5 w-3.5" aria-hidden="true" />
          : <Moon className="h-3.5 w-3.5" aria-hidden="true" />
        }
      </button>

      {/* User menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-3 py-1.5",
              "border border-border",
              "bg-secondary text-foreground",
              "hover:bg-accent hover:text-accent-foreground",
              "transition-all duration-150",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            )}
          >
            {/* Avatar */}
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-info/15 border border-info/25">
              <User className="h-3 w-3 text-info" aria-hidden="true" />
            </span>

            <span className="max-w-[120px] truncate text-sm font-medium">
              {userName ?? "Reviewer"}
            </span>

            <ChevronDown className="h-3 w-3 shrink-0 opacity-50" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align="end"
          className="w-52 border-border bg-popover backdrop-blur-xl"
        >
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-0.5">
              <p className="text-sm font-medium text-popover-foreground">
                {userName ?? "Reviewer"}
              </p>
              {userRole && (
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  {userRole}
                </p>
              )}
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator className="bg-border" />
          <DropdownMenuItem
            onSelect={() => void signOut({ callbackUrl: "/login" })}
            className="gap-2 text-sm text-muted-foreground hover:text-foreground cursor-pointer focus:bg-accent focus:text-accent-foreground"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
