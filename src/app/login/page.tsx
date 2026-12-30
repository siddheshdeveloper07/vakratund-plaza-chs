"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Building2, Lock, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { createClient, isSupabaseConfiguredClient } from "@/lib/supabase/client";
import { Button, Input, Label } from "@/components/ui/primitives";

function getSafeRedirectTarget(): string {
  if (typeof window === "undefined") return "/";
  const raw = new URLSearchParams(window.location.search).get("redirectTo");
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/login")) {
    return "/";
  }
  return raw;
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  const configured = isSupabaseConfiguredClient();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || redirecting) return;
    if (!configured) {
      toast.info("Supabase is not configured yet — redirecting to local Excel mode.");
      window.location.assign(getSafeRedirectTarget());
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        toast.error(error.message);
        setLoading(false);
      } else {
        setRedirecting(true);
        toast.success("Signed in — opening Vakratund Plaza...");
        // Single full navigation guarantees fresh auth cookies reach the server once
        // without the double middleware + SSR round-trip of router.push() + router.refresh().
        window.location.assign(getSafeRedirectTarget());
      }
    } catch {
      toast.error("Login failed");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-[var(--bg-canvas)] px-4 py-8 pt-safe pb-safe">
      <div className="w-full max-w-md surface-card p-5 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center gap-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-primary)] text-white shadow-sm">
            <Building2 className="h-6 w-6" />
          </div>
          <h1 className="font-marathi-display text-2xl sm:text-3xl text-[var(--text-primary)] leading-tight">
            वक्रतुंड प्लाझा
          </h1>
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            सहकारी गृहनिर्माण संस्था मर्यादित
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            Vakratund Plaza Co-operative Housing Society Ltd.
          </p>
        </div>

        {!configured && (
          <div className="rounded-xl border border-[var(--brand-accent-border)] bg-[var(--brand-accent-soft)] p-3 text-xs text-[var(--brand-primary)]">
            Supabase credentials are not set in <code>.env.local</code>. You can continue directly to inspect the live Excel verification mode.
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="login-email">Email</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder="secretary@vakratundplaza.chs"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required={configured}
                className="pl-9 h-11 sm:h-10"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="login-password">Password</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required={configured}
                className="pl-9 h-11 sm:h-10"
              />
            </div>
          </div>

          <Button type="submit" variant="primary" size="lg" className="w-full h-11" disabled={loading || redirecting}>
            <ShieldCheck className="h-4 w-4" />
            {redirecting
              ? "Opening Vakratund Plaza..."
              : loading
              ? "Signing in..."
              : configured
              ? "Sign In"
              : "Continue to Local Preview"}
          </Button>
        </form>

        <div className="text-center text-[11px] text-[var(--text-muted)]">
          <Link href="/" className="hover:underline">
            Back to Society Home
          </Link>
        </div>
      </div>
    </div>
  );
}
