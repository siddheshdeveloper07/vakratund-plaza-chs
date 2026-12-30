"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy, IndianRupee, Printer } from "lucide-react";
import { toast } from "sonner";
import { useAppState } from "@/components/providers/app-state-provider";
import { normalizeUnitCode } from "@/lib/normalize";
import { buildUnitWhatsAppMessageMr, formatDate, formatINR } from "@/lib/format";
import { Badge, Button, StatusBadge } from "@/components/ui/primitives";

export function UnitDetailPageView({ code }: { code: string }) {
  const { dataset, lang, t, openPaymentModal } = useAppState();
  const [copied, setCopied] = useState(false);

  const decoded = decodeURIComponent(code);
  const norm = normalizeUnitCode(decoded);

  const unit = useMemo(
    () =>
      dataset.units.find(
        (u) => u.unit_code_norm === norm || u.unit_code_norm.toLowerCase() === decoded.toLowerCase()
      ) || null,
    [dataset.units, norm, decoded]
  );

  const payments = useMemo(
    () => (unit ? dataset.payments.filter((p) => p.unit_code_norm === unit.unit_code_norm) : []),
    [dataset.payments, unit]
  );

  if (!unit) {
    return (
      <div className="surface-card p-10 text-center space-y-3">
        <p className="text-lg font-bold">Unit not found: {decoded}</p>
        <Link href="/ledger">
          <Button variant="primary">Back to Master Ledger</Button>
        </Link>
      </div>
    );
  }

  const handleCopy = async () => {
    const msg = buildUnitWhatsAppMessageMr(unit);
    await navigator.clipboard.writeText(msg);
    setCopied(true);
    toast.success("WhatsApp reminder copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link href="/ledger" className="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] hover:text-[var(--brand-primary)]">
          <ArrowLeft className="h-4 w-4" />
          {t.nav.ledger}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" size="sm" onClick={() => openPaymentModal(unit.unit_code_norm)}>
            <IndianRupee className="h-3.5 w-3.5" />
            {t.actions.recordPayment}
          </Button>
          <Button variant="secondary" size="sm" onClick={handleCopy}>
            {copied ? <Check className="h-3.5 w-3.5 text-[var(--status-clear)]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? t.actions.copied : t.actions.copyWhatsApp}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" />
            {t.printPdf}
          </Button>
        </div>
      </div>

      <div className="surface-card p-4 sm:p-6 space-y-5 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4 sm:pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold num-tabular">{unit.unit_label_mr}</h1>
              <Badge tone="neutral" className="font-mono">{unit.unit_code_norm}</Badge>
              <StatusBadge status={unit.status} label={t.status[unit.status]} />
            </div>
            <p className="mt-1 text-sm sm:text-base font-medium text-[var(--text-secondary)]">
              {unit.primary_owner_display_mr}
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              {unit.floor_label} · {unit.unit_type} · ₹500/month schedule
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs text-[var(--text-muted)]">
              {lang === "mr" ? "निव्वळ बाकी (३० सप्टें २०२६)" : "Net Balance (30 Sep 2026)"}
            </p>
            <p
              className={`text-2xl sm:text-3xl font-bold num-tabular ${
                unit.net_balance < 0
                  ? "text-[var(--status-advance)]"
                  : unit.net_balance === 0
                  ? "text-[var(--status-clear)]"
                  : "text-[var(--status-overdue)]"
              }`}
            >
              {formatINR(unit.net_balance)}
            </p>
          </div>
        </div>

        {/* Mobile stacked FY breakdown cards */}
        <div className="sm:hidden space-y-2">
          {[
            { name: "FY 2022–23 (Jul 22 – Mar 23)", d: unit.demand_fy22_23, p: unit.paid_fy22_23, a: unit.arrears_fy22_23 },
            { name: "FY 2023–24", d: unit.demand_fy23_24, p: unit.paid_fy23_24, a: unit.arrears_fy23_24 },
            { name: "FY 2024–25", d: unit.demand_fy24_25, p: unit.paid_fy24_25, a: unit.arrears_fy24_25 },
            { name: "FY 2025–26", d: unit.demand_fy25_26, p: unit.paid_fy25_26, a: unit.arrears_fy25_26 },
            { name: "H1 2026–27 (Apr – Sep 26)", d: unit.demand_h1_26_27, p: unit.current_year_paid, a: unit.demand_h1_26_27 - unit.current_year_paid },
          ].map((r) => (
            <div key={r.name} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 space-y-1.5 text-xs num-tabular">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[var(--text-primary)]">{r.name}</span>
                <span className={`font-bold ${r.a > 0 ? "text-[var(--status-overdue)]" : "text-[var(--status-clear)]"}`}>
                  {formatINR(r.a)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                <span>Demand: {formatINR(r.d)}</span>
                <span className="text-[var(--status-clear)]">Paid: {formatINR(r.p)}</span>
              </div>
            </div>
          ))}
          <div className="rounded-xl bg-[var(--brand-primary)] text-white p-3.5 text-xs num-tabular space-y-1">
            <div className="flex justify-between font-bold text-sm">
              <span>Grand Total</span>
              <span>{formatINR(unit.net_balance)}</span>
            </div>
            <div className="flex justify-between opacity-85 text-[11px]">
              <span>Billed: {formatINR(unit.gross_billed)}</span>
              <span>Paid: {formatINR(unit.total_paid)}</span>
            </div>
          </div>
        </div>

        {/* Desktop FY table */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-strong)] bg-[var(--bg-subtle)] text-xs text-[var(--text-secondary)]">
                <th className="py-2 px-3 text-left">Period</th>
                <th className="py-2 px-3 text-right">Standard Demand</th>
                <th className="py-2 px-3 text-right">Paid / Credit (Sheet1)</th>
                <th className="py-2 px-3 text-right">Balance / Arrears</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] num-tabular">
              {[
                { name: "FY 2022–23 (Jul 22 – Mar 23)", d: unit.demand_fy22_23, p: unit.paid_fy22_23, a: unit.arrears_fy22_23 },
                { name: "FY 2023–24", d: unit.demand_fy23_24, p: unit.paid_fy23_24, a: unit.arrears_fy23_24 },
                { name: "FY 2024–25", d: unit.demand_fy24_25, p: unit.paid_fy24_25, a: unit.arrears_fy24_25 },
                { name: "FY 2025–26", d: unit.demand_fy25_26, p: unit.paid_fy25_26, a: unit.arrears_fy25_26 },
                { name: "H1 2026–27 (Apr – Sep 26)", d: unit.demand_h1_26_27, p: unit.current_year_paid, a: unit.demand_h1_26_27 - unit.current_year_paid },
              ].map((r) => (
                <tr key={r.name}>
                  <td className="py-2.5 px-3 font-medium">{r.name}</td>
                  <td className="py-2.5 px-3 text-right">{formatINR(r.d)}</td>
                  <td className="py-2.5 px-3 text-right text-[var(--status-clear)]">{formatINR(r.p)}</td>
                  <td className={`py-2.5 px-3 text-right font-semibold ${r.a > 0 ? "text-[var(--status-overdue)]" : "text-[var(--status-clear)]"}`}>
                    {formatINR(r.a)}
                  </td>
                </tr>
              ))}
              <tr className="bg-[var(--bg-subtle)] font-bold">
                <td className="py-3 px-3">Grand Total</td>
                <td className="py-3 px-3 text-right">{formatINR(unit.gross_billed)}</td>
                <td className="py-3 px-3 text-right text-[var(--status-clear)]">{formatINR(unit.total_paid)}</td>
                <td className="py-3 px-3 text-right">{formatINR(unit.net_balance)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div>
          <h2 className="text-sm font-semibold mb-2">
            {lang === "mr" ? "पावत्यांचा इतिहास" : "Payment History"} ({payments.length})
          </h2>
          {payments.length === 0 ? (
            <p className="text-xs text-[var(--status-overdue)]">
              No payments recorded from July 2022 through September 2026.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)]">
              {payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                  <div>
                    <span className="font-mono font-semibold">{p.receipt_no}</span>
                    <span className="ml-2 text-[var(--text-muted)]">
                      {formatDate(p.payment_date, lang)} · {p.mode}
                    </span>
                  </div>
                  <span className="font-bold num-tabular text-[var(--status-clear)]">
                    {formatINR(p.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
