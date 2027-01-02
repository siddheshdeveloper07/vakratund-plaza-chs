"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  IndianRupee,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Printer,
  Store,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAppState } from "@/components/providers/app-state-provider";
import {
  buildUnitWhatsAppMessageMr,
  buildWhatsAppUrl,
  formatDate,
  formatINR,
  formatOwnerAddress,
  hasOwnerContact,
} from "@/lib/format";
import { Badge, Button, StatusBadge } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export function UnitDetailDrawer() {
  const {
    selectedUnitCode,
    closeUnitDrawer,
    dataset,
    lang,
    t,
    openPaymentModal,
    openOwnerContactModal,
    toggleFlagResolved,
  } = useAppState();
  const [copied, setCopied] = useState(false);

  const unit = useMemo(
    () => dataset.units.find((u) => u.unit_code_norm === selectedUnitCode) || null,
    [dataset.units, selectedUnitCode]
  );

  useEffect(() => {
    if (!unit) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [unit]);

  const unitPayments = useMemo(
    () =>
      unit
        ? dataset.payments.filter((p) => p.unit_code_norm === unit.unit_code_norm)
        : [],
    [dataset.payments, unit]
  );

  const handleCopyWhatsApp = async () => {
    if (!unit) return;
    const msg = buildUnitWhatsAppMessageMr(unit);
    try {
      await navigator.clipboard.writeText(msg);
      setCopied(true);
      toast.success(lang === "mr" ? "मराठी WhatsApp स्मरणपत्र कॉपी झाले!" : "Marathi WhatsApp reminder copied!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  };

  const timelineRows = unit
    ? [
        {
          label: "FY 2022–23",
          sub: lang === "mr" ? "९ महिने" : "9 mo",
          demand: unit.demand_fy22_23,
          paid: unit.paid_fy22_23,
          arrears: unit.arrears_fy22_23,
        },
        {
          label: "FY 2023–24",
          sub: lang === "mr" ? "१२ महिने" : "12 mo",
          demand: unit.demand_fy23_24,
          paid: unit.paid_fy23_24,
          arrears: unit.arrears_fy23_24,
        },
        {
          label: "FY 2024–25",
          sub: lang === "mr" ? "१२ महिने" : "12 mo",
          demand: unit.demand_fy24_25,
          paid: unit.paid_fy24_25,
          arrears: unit.arrears_fy24_25,
        },
        {
          label: "FY 2025–26",
          sub: lang === "mr" ? "१२ महिने" : "12 mo",
          demand: unit.demand_fy25_26,
          paid: unit.paid_fy25_26,
          arrears: unit.arrears_fy25_26,
        },
        {
          label: "H1 2026–27",
          sub: lang === "mr" ? "६ महिने" : "6 mo",
          demand: unit.demand_h1_26_27,
          paid: unit.current_year_paid,
          arrears: Math.max(0, unit.demand_h1_26_27 - unit.current_year_paid),
        },
      ]
    : [];

  return (
    <AnimatePresence>
      {unit && (
        <div className="no-print fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={closeUnitDrawer}
            className="fixed inset-0 bg-slate-950/35 backdrop-blur-[1px]"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-[var(--shadow-elevated)] pt-safe"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-2.5 border-b border-[var(--border-subtle)] px-4 sm:px-5 py-3.5 sm:py-4 shrink-0">
              <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
                <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-accent-soft)] text-[var(--brand-primary)] border border-[var(--brand-accent-border)]">
                  {unit.unit_type === "FLAT" ? (
                    <Building2 className="h-4 w-4 sm:h-5 sm:w-5" />
                  ) : (
                    <Store className="h-4 w-4 sm:h-5 sm:w-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] num-tabular">
                      {unit.unit_label_mr}
                    </h2>
                    <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] sm:text-[11px] text-[var(--text-muted)]">
                      {unit.unit_code_norm}
                    </span>
                    <StatusBadge status={unit.status} label={t.status[unit.status]} />
                  </div>
                  <p className="mt-0.5 text-xs sm:text-sm font-medium text-[var(--text-secondary)] leading-snug">
                    {unit.primary_owner_display_mr}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <Link
                  href={`/units/${encodeURIComponent(unit.unit_code_norm)}`}
                  onClick={closeUnitDrawer}
                  className="inline-flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                  title="Open full page"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <button
                  onClick={closeUnitDrawer}
                  className="inline-flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                  aria-label="Close drawer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-5 py-4 space-y-5 ledger-scroll">
              {/* KPI strip */}
              <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 sm:p-3">
                  <p className="text-[10px] sm:text-[11px] text-[var(--text-muted)] truncate">
                    {lang === "mr" ? "एकूण आकारणी" : "Gross Billed"}
                  </p>
                  <p className="mt-1 text-sm sm:text-base font-bold num-tabular text-[var(--text-primary)] tracking-tight">
                    {formatINR(unit.gross_billed)}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 sm:p-3">
                  <p className="text-[10px] sm:text-[11px] text-[var(--text-muted)] truncate">
                    {lang === "mr" ? "एकूण जमा" : "Total Paid"}
                  </p>
                  <p className="mt-1 text-sm sm:text-base font-bold num-tabular text-[var(--status-clear)] tracking-tight">
                    {formatINR(unit.total_paid)}
                  </p>
                </div>
                <div
                  className={cn(
                    "rounded-xl border p-2.5 sm:p-3",
                    unit.net_balance < 0
                      ? "bg-[var(--status-advance-bg)] border-[var(--status-advance-border)]"
                      : unit.net_balance === 0
                      ? "bg-[var(--status-clear-bg)] border-[var(--status-clear-border)]"
                      : unit.zero_paid_fy22_26
                      ? "bg-[var(--status-overdue-bg)] border-[var(--status-overdue-border)]"
                      : "bg-[var(--status-partial-bg)] border-[var(--status-partial-border)]"
                  )}
                >
                  <p className="text-[10px] sm:text-[11px] text-[var(--text-secondary)] truncate">
                    {unit.net_balance < 0
                      ? lang === "mr"
                        ? "आगाऊ वॉलेट"
                        : "Advance"
                      : lang === "mr"
                      ? "निव्वळ देय"
                      : "Net Due"}
                  </p>
                  <p
                    className={cn(
                      "mt-1 text-sm sm:text-base font-bold num-tabular tracking-tight",
                      unit.net_balance < 0
                        ? "text-[var(--status-advance)]"
                        : unit.net_balance === 0
                        ? "text-[var(--status-clear)]"
                        : unit.zero_paid_fy22_26
                        ? "text-[var(--status-overdue)]"
                        : "text-[var(--status-partial)]"
                    )}
                  >
                    {formatINR(unit.net_balance)}
                  </p>
                </div>
              </div>

              {/* Desktop inline action buttons */}
              <div className="hidden sm:flex flex-wrap gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => openPaymentModal(unit.unit_code_norm)}
                >
                  <IndianRupee className="h-3.5 w-3.5" />
                  {t.actions.recordPayment}
                </Button>
                <Button variant="secondary" size="sm" onClick={handleCopyWhatsApp}>
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-[var(--status-clear)]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? t.actions.copied : t.actions.copyWhatsApp}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => window.print()}>
                  <Printer className="h-3.5 w-3.5" />
                  {t.actions.printReceipt}
                </Button>
              </div>

              {/* Flags / Secretary Verification Notes */}
              {unit.flags.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
                    {lang === "mr" ? "शेरा व तपासणी नोंदी" : "Remarks & Verification Flags"}
                  </h3>
                  {unit.flags.map((f) => (
                    <div
                      key={f.id}
                      className={cn(
                        "flex items-start justify-between gap-3 rounded-xl border p-3 text-xs",
                        f.is_resolved
                          ? "border-[var(--border-subtle)] bg-[var(--bg-canvas)] opacity-75"
                          : f.severity === "HIGH"
                          ? "border-[var(--status-overdue-border)] bg-[var(--status-overdue-bg)]"
                          : "border-[var(--status-partial-border)] bg-[var(--status-partial-bg)]"
                      )}
                    >
                      <div className="flex items-start gap-2">
                        {f.is_resolved ? (
                          <CheckCircle2 className="h-4 w-4 text-[var(--status-clear)] shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle
                            className={cn(
                              "h-4 w-4 shrink-0 mt-0.5",
                              f.severity === "HIGH"
                                ? "text-[var(--status-overdue)]"
                                : "text-[var(--status-partial)]"
                            )}
                          />
                        )}
                        <div>
                          <p className="font-semibold text-[var(--text-primary)]">
                            {lang === "mr" ? f.title_mr : f.title_en}
                          </p>
                          <p className="mt-0.5 text-[var(--text-secondary)] leading-relaxed">
                            {f.note_text}
                          </p>
                        </div>
                      </div>
                      {f.flag_type !== "VERIFIED_TICK" && (
                        <button
                          onClick={() => toggleFlagResolved(f.id)}
                          className="shrink-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1 text-[11px] font-medium hover:bg-[var(--bg-subtle)] cursor-pointer"
                        >
                          {f.is_resolved ? t.actions.reopen : t.actions.resolve}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* FY Demand vs Paid Timeline */}
              <div>
                <h3 className="mb-2.5 text-xs font-semibold text-[var(--text-secondary)]">
                  {lang === "mr"
                    ? "आर्थिक वर्षनिहाय तपशील (जुनी यादी + Sheet1)"
                    : "FY Demand vs. Paid Timeline (जुनी यादी + Sheet1)"}
                </h3>
                <div className="space-y-2">
                  {timelineRows.map((row) => {
                    const paidPct = row.demand > 0 ? Math.min(100, Math.round((row.paid / row.demand) * 100)) : 0;
                    return (
                      <div
                        key={row.label}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-[var(--text-primary)] num-tabular">
                              {row.label}
                            </span>
                            <span className="text-[var(--text-muted)]">({row.sub})</span>
                          </div>
                          <div className="flex items-center gap-2.5 num-tabular">
                            <span className="text-[var(--status-clear)]">
                              {lang === "mr" ? "जमा" : "Paid"}: {formatINR(row.paid)}
                            </span>
                            <span
                              className={cn(
                                "font-semibold",
                                row.arrears > 0
                                  ? "text-[var(--status-overdue)]"
                                  : "text-[var(--status-clear)]"
                              )}
                            >
                              {lang === "mr" ? "बाकी" : "Due"}: {formatINR(row.arrears)}
                            </span>
                          </div>
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${paidPct}%`,
                              backgroundColor:
                                paidPct >= 100
                                  ? "var(--status-clear)"
                                  : paidPct > 0
                                  ? "var(--status-partial)"
                                  : "var(--status-overdue)",
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Co-owners, Contact & Address */}
              {unit.owners.length > 0 && (
                <div>
                  <h3 className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
                    {lang === "mr"
                      ? "मालक / सह-मालक संपर्क व पत्ता"
                      : "Owner Contact & Address"}
                  </h3>
                  <div className="space-y-2">
                    {unit.owners.map((o, i) => {
                      const addr = formatOwnerAddress(o.contact);
                      const saved = hasOwnerContact(o.contact);
                      const waUrl = buildWhatsAppUrl(
                        o.contact?.whatsapp_number || o.contact?.phone,
                        buildUnitWhatsAppMessageMr(unit)
                      );
                      return (
                        <div
                          key={`${o.name_norm}-${i}`}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <User className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" />
                              <span className="font-semibold text-[var(--text-primary)] truncate">
                                {o.name_mr}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <Badge tone={o.role === "PRIMARY" ? "brand" : "neutral"}>
                                {o.role}
                              </Badge>
                              <button
                                type="button"
                                onClick={() =>
                                  openOwnerContactModal({
                                    owner_id: o.owner_id ?? null,
                                    full_name_norm: o.name_norm,
                                    full_name_mr: o.name_mr,
                                    unit_code_norm: unit.unit_code_norm,
                                    unit_labels_mr: [unit.unit_label_mr],
                                    existingContact: o.contact ?? null,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1 text-[11px] font-medium hover:bg-[var(--bg-subtle)] cursor-pointer"
                              >
                                <Pencil className="h-3 w-3" />
                                {saved
                                  ? lang === "mr"
                                    ? "संपादित करा"
                                    : "Edit"
                                  : lang === "mr"
                                  ? "पत्ता जोडा"
                                  : "Add"}
                              </button>
                            </div>
                          </div>

                          {saved ? (
                            <div className="space-y-1.5 pt-1 border-t border-[var(--border-subtle)]">
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                {o.contact?.phone && (
                                  <a
                                    href={`tel:${o.contact.phone}`}
                                    className="inline-flex items-center gap-1 font-semibold text-[var(--brand-primary)] hover:underline num-tabular"
                                  >
                                    <Phone className="h-3 w-3" />
                                    {o.contact.phone}
                                  </a>
                                )}
                                {o.contact?.alternate_phone && (
                                  <a
                                    href={`tel:${o.contact.alternate_phone}`}
                                    className="text-[var(--text-secondary)] hover:underline num-tabular"
                                  >
                                    Alt: {o.contact.alternate_phone}
                                  </a>
                                )}
                                {waUrl && (
                                  <a
                                    href={waUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 font-medium text-[var(--status-clear)] hover:underline"
                                  >
                                    <MessageCircle className="h-3 w-3" />
                                    WhatsApp
                                  </a>
                                )}
                                {o.contact?.email && (
                                  <a
                                    href={`mailto:${o.contact.email}`}
                                    className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:underline"
                                  >
                                    <Mail className="h-3 w-3" />
                                    {o.contact.email}
                                  </a>
                                )}
                              </div>
                              {addr && (
                                <p className="flex items-start gap-1.5 text-[var(--text-secondary)] leading-relaxed">
                                  <MapPin className="h-3 w-3 text-[var(--text-muted)] shrink-0 mt-0.5" />
                                  <span>{addr}</span>
                                </p>
                              )}
                              {o.contact?.notes && (
                                <p className="text-[11px] text-[var(--text-muted)]">
                                  {o.contact.notes}
                                </p>
                              )}
                            </div>
                          ) : (
                            <p className="text-[11px] text-[var(--text-muted)]">
                              {lang === "mr"
                                ? "फोन नंबर व पत्ता अद्याप नोंदवलेला नाही."
                                : "No phone number or address recorded yet."}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Payment History */}
              <div>
                <h3 className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
                  {lang === "mr" ? "नोंदवलेल्या जमा पावत्या" : "Recorded Payment Receipts"} ({unitPayments.length})
                </h3>
                {unitPayments.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-4 text-center text-xs text-[var(--status-overdue)] bg-[var(--status-overdue-bg)]/40">
                    {lang === "mr"
                      ? "जुलै २०२२ पासून कोणतीही जमा रक्कम नोंद नाही (शून्य जमा)"
                      : "No payments recorded since July 2022 (Zero-Paid Ever)"}
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)]">
                    {unitPayments.map((p) => (
                      <div key={p.id} className="flex items-center justify-between px-3 py-2.5 text-xs">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-medium text-[var(--text-primary)]">
                              {p.receipt_no}
                            </span>
                            <Badge tone={p.is_opening_import ? "neutral" : "clear"}>
                              {p.mode}
                            </Badge>
                          </div>
                          <p className="mt-0.5 text-[var(--text-muted)]">
                            {formatDate(p.payment_date, lang)}
                            {p.billing_period_code ? ` · ${p.billing_period_code}` : ""}
                            {p.remarks ? ` · ${p.remarks}` : ""}
                          </p>
                        </div>
                        <span className="font-semibold num-tabular text-[var(--status-clear)]">
                          {formatINR(p.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Mobile Sticky Thumb-Reach Action Bar */}
            <div className="sm:hidden shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-md px-4 pt-2.5 pb-safe flex items-center gap-2">
              <Button
                variant="primary"
                size="lg"
                className="flex-1 h-11"
                onClick={() => openPaymentModal(unit.unit_code_norm)}
              >
                <IndianRupee className="h-4 w-4" />
                {t.actions.recordPayment}
              </Button>
              <Button
                variant="secondary"
                size="lg"
                className="h-11 px-3.5"
                onClick={handleCopyWhatsApp}
                aria-label={t.actions.copyWhatsApp}
              >
                {copied ? (
                  <Check className="h-4 w-4 text-[var(--status-clear)]" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
              <Button
                variant="secondary"
                size="lg"
                className="h-11 px-3.5"
                onClick={() => window.print()}
                aria-label={t.actions.printReceipt}
              >
                <Printer className="h-4 w-4" />
              </Button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
