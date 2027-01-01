"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, ShieldCheck, AlertCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export default function LoginPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError("Invalid email or password. Please try again.");
      } else {
        router.push("/overview");
        router.refresh();
      }
    });
  }

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-background flex items-center justify-center p-4">
      {/* Background ambience — dark mode only glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      >
        {/* Primary glow — only visible in dark mode via opacity-0 light / opacity-100 dark */}
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 h-[480px] w-[640px] rounded-full bg-info/8 blur-[120px] dark:opacity-100 opacity-0" />
        {/* Secondary glow */}
        <div className="absolute -bottom-48 -right-24 h-[400px] w-[400px] rounded-full bg-info/5 blur-[100px] dark:opacity-100 opacity-0" />
        {/* Fine grid texture — very subtle in both modes */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "linear-gradient(currentColor 1px, transparent 1px), linear-gradient(90deg, currentColor 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
      </div>

      {/* Card */}
      <div className="relative w-full max-w-sm">
        {/* Subtle top border glow */}
        <div
          aria-hidden="true"
          className="absolute -top-px left-1/2 -translate-x-1/2 h-px w-3/4 bg-gradient-to-r from-transparent via-info/40 to-transparent"
        />

        <div
          className={cn(
            "rounded-2xl p-8",
            "bg-card border border-border",
            "shadow-xl backdrop-blur-2xl",
          )}
        >
          {/* Brand mark */}
          <div className="mb-8 flex flex-col items-center gap-3">
            <div className="relative flex h-12 w-12 items-center justify-center">
              <div className="absolute inset-0 rounded-xl bg-info/10 blur-md" />
              <div className="relative flex h-12 w-12 items-center justify-center rounded-xl border border-info/30 bg-surface-inset">
                <ShieldCheck
                  className="h-5 w-5 text-info"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="text-center">
              <h1 className="text-foreground text-lg font-semibold tracking-tight">
                Resonance Proxy
              </h1>
              <p className="mt-0.5 text-xs font-medium text-muted-foreground uppercase tracking-widest">
                Governance Console
              </p>
            </div>
          </div>

          {/* Divider */}
          <div className="mb-6 h-px w-full bg-gradient-to-r from-transparent via-border to-transparent" />

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {/* Error state */}
            {error && (
              <div
                role="alert"
                className={cn(
                  "flex items-start gap-2.5 rounded-lg px-3.5 py-3",
                  "bg-destructive/10 border border-destructive/30",
                  "text-destructive-badge-foreground text-sm",
                )}
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {/* Email */}
            <div className="space-y-1.5">
              <Label
                htmlFor="email"
                className="text-xs font-medium text-muted-foreground uppercase tracking-wider"
              >
                Email
              </Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="reviewer@company.com"
                disabled={isPending}
                className={cn(
                  "h-10 rounded-lg",
                  "focus-visible:ring-ring focus-visible:border-ring",
                  "transition-all duration-200",
                )}
              />
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <Label
                htmlFor="password"
                className="text-xs font-medium text-muted-foreground uppercase tracking-wider"
              >
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  disabled={isPending}
                  className={cn(
                    "h-10 rounded-lg pr-10",
                    "focus-visible:ring-ring focus-visible:border-ring",
                    "transition-all duration-200",
                  )}
                />
                <button
                  type="button"
                  tabIndex={0}
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                >
                  {showPassword
                    ? <EyeOff className="h-4 w-4" aria-hidden="true" />
                    : <Eye className="h-4 w-4" aria-hidden="true" />
                  }
                </button>
              </div>
            </div>

            {/* Submit */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isPending || !email || !password}
                className={cn(
                  "relative w-full h-10 rounded-lg overflow-hidden",
                  "text-sm font-medium text-info-foreground",
                  "transition-all duration-200",
                  "disabled:opacity-50 disabled:cursor-not-allowed",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  // Brand gradient background
                  "bg-gradient-to-r from-info to-info/80",
                  "hover:from-info/90 hover:to-info/70",
                  "shadow-[0_2px_16px_var(--color-info)/0.25]",
                  "hover:shadow-[0_4px_24px_var(--color-info)/0.35]",
                )}
              >
                {isPending ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Signing in…
                  </span>
                ) : (
                  "Sign in"
                )}
              </button>
            </div>
          </form>

          {/* Footer note */}
          <p className="mt-6 text-center text-[10px] text-muted-foreground/85 leading-relaxed">
            Access is restricted to authorized reviewers.
            <br />
            Contact your administrator to request access.
          </p>
        </div>

        {/* Version tag — decorative, not essential */}
        <p className="mt-4 text-center text-[10px] text-muted-foreground/65" aria-hidden="true">
          Resonance Proxy v0.1 · Agent Output Governance
        </p>
      </div>
    </div>
  );
}
