"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  Boxes,
  Building2,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  Home,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Printer,
  Search,
  ShieldCheck,
  Sun,
  UploadCloud,
  Users,
  X,
} from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { createClient, isSupabaseConfiguredClient } from "@/lib/supabase/client";
import { CommandPalette } from "./command-palette";
import { UnitDetailDrawer } from "./unit-detail-drawer";
import { RecordPaymentModal } from "./record-payment-modal";
import { EditOwnerContactModal } from "./edit-owner-contact-modal";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/primitives";

const NAV_ITEMS = [
  { href: "/", key: "home", icon: Home },
  { href: "/dashboard", key: "overview", icon: LayoutDashboard },
  { href: "/ledger", key: "ledger", icon: FileSpreadsheet },
  { href: "/owners", key: "owners", icon: Users },
  { href: "/collections", key: "collections", icon: Landmark },
  { href: "/import", key: "importAudit", icon: UploadCloud },
  { href: "/inventory", key: "inventory", icon: Boxes },
  { href: "/documents", key: "docs", icon: FileText },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const {
    lang,
    setLang,
    t,
    dataset,
    setCommandOpen,
    unitTypeFilter,
    setUnitTypeFilter,
    statusFilter,
  } = useAppState();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const exportUrl = `/api/export/excel?type=${unitTypeFilter}&status=${statusFilter}`;

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileMenuOpen]);

  const isMoreRouteActive = ["/collections", "/import", "/inventory", "/documents"].some((p) =>
    pathname.startsWith(p)
  );

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      if (isSupabaseConfiguredClient()) {
        const supabase = createClient();
        const { error } = await supabase.auth.signOut();
        if (error) {
          toast.error(error.message);
          return;
        }
        toast.success(
          lang === "mr" ? "यशस्वीरित्या लॉग आउट झाले" : "Signed out successfully"
        );
      } else {
        toast.info(
          lang === "mr"
            ? "लॉगिन पृष्ठावर परत जात आहे"
            : "Returning to login screen"
        );
      }
      setMobileMenuOpen(false);
      // Single navigation clears all in-memory user state and avoids double round-trips.
      window.location.assign("/login");
    } catch {
      toast.error(lang === "mr" ? "लॉग आउट करताना त्रुटी" : "Failed to sign out");
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Collapsible Left Sidebar */}
      <aside
        className={cn(
          "no-print hidden lg:flex flex-col shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-card)] transition-all duration-200 sticky top-0 h-[100dvh]",
          collapsed ? "w-[74px]" : "w-[260px]"
        )}
      >
        {/* Brand */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 h-16">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-white shadow-xs">
              <Building2 className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[var(--text-primary)] leading-tight">
                  {t.societyShort}
                </p>
                <p className="truncate text-[11px] text-[var(--text-muted)]">
                  {t.roleTitle}
                </p>
              </div>
            )}
          </Link>
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-[var(--brand-accent-soft)] text-[var(--brand-primary)] border border-[var(--brand-accent-border)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] border border-transparent"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{t.nav[item.key]}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Source Status Footer & Logout */}
        <div className="border-t border-[var(--border-subtle)] p-3 space-y-2">
          {!collapsed ? (
            <div className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-3 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-primary)]">
                {dataset.sourceMode === "SUPABASE" ? (
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--status-clear)]" />
                ) : (
                  <Database className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                )}
                <span>
                  {dataset.sourceMode === "SUPABASE"
                    ? "Supabase Live"
                    : dataset.sourceMode === "EXCEL_LOCAL"
                    ? "Excel Verified Mode"
                    : "Demo Fallback"}
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] num-tabular">
                {dataset.sectionTotals.GRAND_TOTAL.unit_count} units · ₹500/mo
              </p>
              <p className="text-[10px] text-[var(--text-muted)]">
                {t.periodBadge}
              </p>
            </div>
          ) : (
            <div className="flex justify-center" title={t.sourceBanner[dataset.sourceMode]}>
              <Database className="h-4 w-4 text-[var(--brand-primary)]" />
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            title={t.actions.logout}
            aria-label={t.actions.logout}
            className={cn(
              "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium border border-[var(--border-subtle)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--status-overdue-bg)] hover:text-[var(--status-overdue)] hover:border-[var(--status-overdue-border)] disabled:opacity-50 cursor-pointer",
              collapsed && "justify-center px-2"
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && (
              <span className="truncate">
                {loggingOut ? t.actions.loggingOut : t.actions.logout}
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Navigation */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div
            className="no-print fixed inset-0 z-50 lg:hidden flex"
            onClick={() => setMobileMenuOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 36 }}
              className="relative z-10 flex h-full w-[min(296px,84vw)] flex-col bg-[var(--bg-card)] border-r border-[var(--border-subtle)] shadow-2xl pt-safe pb-safe"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 h-16 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-white shadow-xs">
                    <Building2 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold leading-tight">{t.societyShort}</p>
                    <p className="truncate text-[11px] text-[var(--text-muted)]">{t.roleTitle}</p>
                  </div>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 space-y-1 p-3 overflow-y-auto overscroll-contain">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-colors min-h-[46px]",
                        active
                          ? "bg-[var(--brand-accent-soft)] text-[var(--brand-primary)] border border-[var(--brand-accent-border)]"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] border border-transparent"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{t.nav[item.key]}</span>
                    </Link>
                  );
                })}

                {/* Quick Mobile Actions */}
                <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] space-y-1.5">
                  <a
                    href={exportUrl}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] min-h-[44px]"
                  >
                    <Download className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
                    <span>{t.exportExcel}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setTimeout(() => window.print(), 220);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] min-h-[44px] cursor-pointer"
                  >
                    <Printer className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
                    <span>{t.printPdf}</span>
                  </button>
                </div>
              </nav>

              <div className="border-t border-[var(--border-subtle)] p-3 space-y-2.5 shrink-0">
                <div className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-3 space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-primary)]">
                    {dataset.sourceMode === "SUPABASE" ? (
                      <ShieldCheck className="h-3.5 w-3.5 text-[var(--status-clear)]" />
                    ) : (
                      <Database className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                    )}
                    <span>
                      {dataset.sourceMode === "SUPABASE"
                        ? "Supabase Live"
                        : dataset.sourceMode === "EXCEL_LOCAL"
                        ? "Excel Verified Mode"
                        : "Demo Fallback"}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] num-tabular">
                    {dataset.sectionTotals.GRAND_TOTAL.unit_count} units · ₹500/mo · {t.periodBadge}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="flex w-full items-center justify-center gap-2.5 rounded-xl px-3 py-3 text-sm font-medium border border-[var(--border-subtle)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--status-overdue-bg)] hover:text-[var(--status-overdue)] hover:border-[var(--status-overdue-border)] disabled:opacity-50 cursor-pointer min-h-[46px]"
                >
                  <LogOut className="h-4 w-4 shrink-0" />
                  <span>{loggingOut ? t.actions.loggingOut : t.actions.logout}</span>
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Top Command Bar */}
        <header className="no-print sticky top-0 z-30 flex h-14 sm:h-16 items-center justify-between gap-2 sm:gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] px-3 sm:px-4 lg:px-6 backdrop-blur-md pt-safe">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] active:scale-95 transition-transform cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Quick Fetch Command Trigger */}
            <button
              onClick={() => setCommandOpen(true)}
              className="flex h-10 sm:h-9 w-full max-w-md items-center justify-between gap-2 rounded-xl sm:rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-left text-xs sm:text-sm text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] cursor-pointer min-w-0"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Search className="h-4 w-4 shrink-0" />
                <span className="truncate sm:hidden">
                  {lang === "mr" ? "फ्लॅट / मालक शोधा..." : "Search unit / owner..."}
                </span>
                <span className="truncate hidden sm:inline">{t.searchPlaceholder}</span>
              </span>
              <kbd className="hidden sm:inline-flex items-center rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                {t.commandHint}
              </kbd>
            </button>

            {/* Quick Unit Type Filter Pill (Desktop) */}
            <div className="hidden xl:flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
              {(["ALL", "FLAT", "SHOP"] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setUnitTypeFilter(type)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                    unitTypeFilter === type
                      ? "bg-[var(--bg-card)] text-[var(--brand-primary)] shadow-xs"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  )}
                >
                  {type === "ALL" ? t.filters.all : type === "FLAT" ? t.filters.flats : t.filters.shops}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Marathi / English Toggle */}
            <div className="flex items-center rounded-xl sm:rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
              <button
                onClick={() => setLang("mr")}
                className={cn(
                  "rounded-lg sm:rounded-md px-2 sm:px-2.5 py-1.5 sm:py-1 text-[11px] sm:text-xs font-semibold cursor-pointer transition-colors",
                  lang === "mr"
                    ? "bg-[var(--brand-primary)] text-white"
                    : "text-[var(--text-muted)]"
                )}
              >
                <span className="min-[390px]:hidden">मर</span>
                <span className="hidden min-[390px]:inline">मराठी</span>
              </button>
              <button
                onClick={() => setLang("en")}
                className={cn(
                  "rounded-lg sm:rounded-md px-2 sm:px-2.5 py-1.5 sm:py-1 text-[11px] sm:text-xs font-semibold cursor-pointer transition-colors",
                  lang === "en"
                    ? "bg-[var(--brand-primary)] text-white"
                    : "text-[var(--text-muted)]"
                )}
              >
                EN
              </button>
            </div>

            <a href={exportUrl} className="hidden md:inline-flex">
              <Button variant="secondary" size="sm">
                <Download className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">{t.exportExcel}</span>
              </Button>
            </a>

            <Button
              variant="secondary"
              size="sm"
              className="hidden sm:inline-flex"
              onClick={() => window.print()}
            >
              <Printer className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">{t.printPdf}</span>
            </Button>

            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="inline-flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-xl sm:rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] active:scale-95 transition-all cursor-pointer"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </header>

        {/* Subtle Non-Supabase Source Banner */}
        {dataset.sourceMode !== "SUPABASE" && (
          <div className="no-print border-b border-[var(--brand-accent-border)] bg-[var(--brand-accent-soft)] px-3 sm:px-4 lg:px-6 py-1.5 text-[11px] font-medium text-[var(--brand-primary)] flex items-center justify-between gap-2">
            <span className="truncate">{t.sourceBanner[dataset.sourceMode]}</span>
            <Link href="/import" className="underline underline-offset-2 shrink-0 whitespace-nowrap font-semibold">
              {lang === "mr" ? "पडताळणी" : "Verify"}
            </Link>
          </div>
        )}

        {/* Print-Only Formal Marathi Header */}
        <div className="print-only mb-3 border-b-2 border-slate-900 pb-2 text-center">
          <h1 className="text-lg font-bold">{dataset.societyNameMr}</h1>
          <p className="text-xs text-slate-700">
            {dataset.societyNameEn} · देखभाल शुल्क व थकबाकी अहवाल ({t.periodBadge})
          </p>
        </div>

        {/* Page Body */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-4 lg:px-6 py-4 sm:py-5 main-mobile-pad print-full-width">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Quick Nav (4 primary routes + More drawer trigger) */}
      <nav
        aria-label="Mobile navigation"
        className="no-print fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 lg:hidden items-center border-t border-[var(--border-subtle)] bg-[var(--bg-glass)] px-1 pt-1.5 pb-safe backdrop-blur-lg shadow-[0_-4px_20px_-10px_rgba(15,23,42,0.12)]"
      >
        {NAV_ITEMS.slice(0, 4).map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 px-1 min-h-[48px] text-[10px] font-medium transition-colors active:scale-95",
                active
                  ? "text-[var(--brand-primary)]"
                  : "text-[var(--text-muted)]"
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-10 items-center justify-center rounded-full transition-colors",
                  active && "bg-[var(--brand-accent-soft)]"
                )}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span className="truncate max-w-full leading-tight">
                {t.mobileNav[item.key as keyof typeof t.mobileNav]}
              </span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 px-1 min-h-[48px] text-[10px] font-medium transition-colors active:scale-95 cursor-pointer",
            isMoreRouteActive
              ? "text-[var(--brand-primary)]"
              : "text-[var(--text-muted)]"
          )}
          aria-label="More menu"
        >
          <span
            className={cn(
              "flex h-6 w-10 items-center justify-center rounded-full transition-colors",
              isMoreRouteActive && "bg-[var(--brand-accent-soft)]"
            )}
          >
            <MoreHorizontal className="h-[18px] w-[18px]" />
          </span>
          <span className="truncate max-w-full leading-tight">{t.mobileNav.more}</span>
        </button>
      </nav>

      {/* Global Overlays */}
      <CommandPalette />
      <UnitDetailDrawer />
      <RecordPaymentModal />
      <EditOwnerContactModal />
    </div>
  );
}
