"use client";

import React, { useMemo, useState } from "react";
import { IndianRupee, Landmark, Plus, Search } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { formatDate, formatINR, formatVarianceINR } from "@/lib/format";
import { Badge, Button, Input, Label, Select } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import type { PassbookAdjustment } from "@/lib/types";

export function CollectionsView() {
  const { dataset, lang, t, openPaymentModal, openUnitDrawer, addPassbookAdjustment } =
    useAppState();

  const [query, setQuery] = useState("");
  const [showOpening, setShowOpening] = useState(false);
  const [adjType, setAdjType] = useState<PassbookAdjustment["adjustment_type"]>("BANK_INTEREST");
  const [adjAmount, setAdjAmount] = useState("");
  const [adjDesc, setAdjDesc] = useState("");

  const gt = dataset.sectionTotals.GRAND_TOTAL;
  const pbTotal = dataset.passbook.total_inflow;
  const varVsMar26 = pbTotal - gt.paid_fy22_26;
  const varVsTotal = pbTotal - gt.total_paid;
  const adjSum = dataset.passbookAdjustments.reduce((s, a) => s + a.amount, 0);

  const filteredPayments = useMemo(() => {
    let list = dataset.payments;
    if (!showOpening) {
      const liveOrCurr = list.filter(
        (p) => !p.is_opening_import || p.mode === "CURRENT_YEAR_IMPORT"
      );
      list = liveOrCurr;
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.unit_code_norm.toLowerCase().includes(q) ||
          p.unit_label_mr.toLowerCase().includes(q) ||
          p.owner_display_mr.toLowerCase().includes(q) ||
          p.receipt_no.toLowerCase().includes(q)
      );
    }
    return list.slice(0, 120);
  }, [dataset.payments, showOpening, query]);

  const handleAddAdj = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(adjAmount);
    if (!Number.isFinite(num) || num === 0 || !adjDesc.trim()) return;
    addPassbookAdjustment({
      adjustment_type: adjType,
      amount: num,
      description: adjDesc.trim(),
      txn_date: new Date().toISOString().slice(0, 10),
    });
    setAdjAmount("");
    setAdjDesc("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{t.nav.collections}</h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            {lang === "mr"
              ? "पावती व्यवस्थापन आणि बँक पासबुक जुळणी (पासबुक आवक C94)"
              : "Receipt management and bank passbook reconciliation (C94 snapshot)"}
          </p>
        </div>
        <Button variant="primary" size="md" className="h-10 sm:h-9 w-full sm:w-auto justify-center" onClick={() => openPaymentModal()}>
          <IndianRupee className="h-4 w-4" />
          {t.actions.recordPayment}
        </Button>
      </div>

      {/* Passbook Reconciliation Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="surface-card p-4 sm:p-5 lg:col-span-7 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-accent-soft)] text-[var(--brand-primary)]">
                <Landmark className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">
                  {lang === "mr" ? "बँक पासबुक जुळणी" : "Bank Passbook Reconciliation"}
                </h2>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {dataset.passbook.source_cell}
                </p>
              </div>
            </div>
            <Badge tone="brand">
              {dataset.passbook.snapshot_date}
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <p className="text-[11px] text-[var(--text-muted)]">
                {lang === "mr" ? "पासबुक आवक" : "Passbook Inflow"}
              </p>
              <p className="mt-1 text-xl font-bold num-tabular text-[var(--brand-primary)]">
                {formatINR(pbTotal)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <p className="text-[11px] text-[var(--text-muted)]">
                {lang === "mr" ? "विरुद्ध मार्च २०२६ क्रेडिट" : "vs. FY22–26 Credits"}
              </p>
              <p className="mt-1 text-xl font-bold num-tabular text-[var(--status-clear)]">
                {formatVarianceINR(varVsMar26)}
              </p>
              <p className="text-[10px] text-[var(--text-muted)] num-tabular">
                Ledger: {formatINR(gt.paid_fy22_26)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <p className="text-[11px] text-[var(--text-muted)]">
                {lang === "mr" ? "विरुद्ध एकूण जमा (चालू सह)" : "vs. Total Incl. Curr Yr"}
              </p>
              <p className="mt-1 text-xl font-bold num-tabular text-[var(--status-overdue)]">
                {formatVarianceINR(varVsTotal)}
              </p>
              <p className="text-[10px] text-[var(--text-muted)] num-tabular">
                Ledger: {formatINR(gt.total_paid)}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] p-3 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">
                {lang === "mr" ? "नोंदवलेली समायोजने (व्याज/दंड/इतर)" : "Recorded Adjustments (Interest/Charges)"}
              </span>
              <span className="font-semibold num-tabular">{formatVarianceINR(adjSum)}</span>
            </div>
            <div className="flex justify-between border-t border-[var(--border-subtle)] pt-1.5 font-semibold">
              <span>{lang === "mr" ? "समायोजनानंतरची निव्वळ तफावत (vs Total)" : "Adjusted Residual Variance (vs Total)"}</span>
              <span className="num-tabular text-[var(--brand-primary)]">
                {formatVarianceINR(varVsTotal - adjSum)}
              </span>
            </div>
          </div>
        </div>

        {/* Add Reconciliation Adjustment Form */}
        <div className="surface-card p-4 sm:p-5 lg:col-span-5">
          <h2 className="text-sm font-semibold mb-3">
            {lang === "mr" ? "तफावत समायोजन नोंद जोडा" : "Add Passbook Adjustment"}
          </h2>
          <form onSubmit={handleAddAdj} className="space-y-3">
            <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label>{lang === "mr" ? "प्रकार" : "Type"}</Label>
                <Select
                  value={adjType}
                  onChange={(e) => setAdjType(e.target.value as PassbookAdjustment["adjustment_type"])}
                >
                  <option value="BANK_INTEREST">Bank Interest</option>
                  <option value="UNALLOCATED_DEPOSIT">Unallocated Deposit</option>
                  <option value="PENALTY">Penalty / Late Fee</option>
                  <option value="BANK_CHARGE">Bank Charge (-)</option>
                  <option value="RECON_NOTE">Recon Note</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>{lang === "mr" ? "रक्कम (₹)" : "Amount (₹)"}</Label>
                <Input
                  type="number"
                  inputMode="numeric"
                  placeholder="e.g. 5000"
                  value={adjAmount}
                  onChange={(e) => setAdjAmount(e.target.value)}
                  className="num-tabular"
                  required
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>{lang === "mr" ? "तपशील" : "Description"}</Label>
              <Input
                placeholder={lang === "mr" ? "उदा. बचत खाते व्याज Q2" : "e.g., Savings interest Q2"}
                value={adjDesc}
                onChange={(e) => setAdjDesc(e.target.value)}
                required
              />
            </div>
            <Button type="submit" variant="secondary" size="md" className="w-full h-10 sm:h-9">
              <Plus className="h-3.5 w-3.5" />
              {lang === "mr" ? "समायोजन जोडा" : "Add Adjustment"}
            </Button>
          </form>

          {dataset.passbookAdjustments.length > 0 && (
            <div className="mt-4 space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
              {dataset.passbookAdjustments.map((a) => (
                <div key={a.id} className="flex items-center justify-between text-xs">
                  <span className="truncate text-[var(--text-secondary)] pr-2">
                    {a.description}
                  </span>
                  <span className="font-semibold num-tabular shrink-0 text-[var(--status-clear)]">
                    {formatVarianceINR(a.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Receipts & Payment Register */}
      <div className="surface-card overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-subtle)] p-4">
          <h2 className="text-sm font-semibold">
            {lang === "mr" ? "पावत्या व जमा नोंदवही" : "Receipts & Collections Register"} ({filteredPayments.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => setShowOpening((v) => !v)}
              className={cn(
                "rounded-lg border px-2.5 py-2 sm:py-1 text-xs font-medium cursor-pointer",
                showOpening
                  ? "bg-[var(--brand-primary)] text-white border-transparent"
                  : "bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-subtle)]"
              )}
            >
              {lang === "mr" ? "FY22–26 ओपनिंग क्रेडिट्स दाखवा" : "Include FY22–26 Opening Credits"}
            </button>
            <div className="relative flex-1 min-w-[160px] sm:w-56 sm:flex-none">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Receipt / Unit / Owner"
                className="pl-8 h-9 sm:h-8 text-sm sm:text-xs"
              />
            </div>
          </div>
        </div>

        {/* Mobile Receipt Card List */}
        <div className="md:hidden divide-y divide-[var(--border-subtle)]">
          {filteredPayments.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => openUnitDrawer(p.unit_code_norm)}
              className="w-full text-left p-3.5 active:bg-[var(--brand-accent-soft)]/50 cursor-pointer space-y-1.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-bold text-sm num-tabular text-[var(--text-primary)]">
                      {p.unit_label_mr}
                    </span>
                    <Badge tone={p.is_opening_import ? "neutral" : "clear"}>
                      {p.mode}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)] truncate">
                    {p.owner_display_mr}
                  </p>
                </div>
                <span className="font-bold text-sm num-tabular text-[var(--status-clear)] shrink-0">
                  {formatINR(p.amount)}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-[var(--text-muted)]">
                <span className="font-mono">{p.receipt_no}</span>
                <span>
                  {formatDate(p.payment_date, lang)} · {p.billing_period_code || "ADVANCE"}
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                <th className="py-2.5 px-3 text-left font-semibold">Receipt No</th>
                <th className="py-2.5 px-3 text-left font-semibold">Date</th>
                <th className="py-2.5 px-3 text-left font-semibold">Unit</th>
                <th className="py-2.5 px-3 text-left font-semibold">Owner</th>
                <th className="py-2.5 px-3 text-left font-semibold">Period</th>
                <th className="py-2.5 px-3 text-left font-semibold">Mode</th>
                <th className="py-2.5 px-3 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredPayments.map((p) => (
                <tr
                  key={p.id}
                  onClick={() => openUnitDrawer(p.unit_code_norm)}
                  className="cursor-pointer hover:bg-[var(--brand-accent-soft)]/50"
                >
                  <td className="py-2 px-3 font-mono font-medium">{p.receipt_no}</td>
                  <td className="py-2 px-3 whitespace-nowrap text-[var(--text-secondary)]">
                    {formatDate(p.payment_date, lang)}
                  </td>
                  <td className="py-2 px-3 font-semibold num-tabular">{p.unit_label_mr}</td>
                  <td className="py-2 px-3 max-w-[220px] truncate">{p.owner_display_mr}</td>
                  <td className="py-2 px-3">{p.billing_period_code || "ADVANCE"}</td>
                  <td className="py-2 px-3">
                    <Badge tone={p.is_opening_import ? "neutral" : "clear"}>
                      {p.mode}
                    </Badge>
                  </td>
                  <td className="py-2 px-3 text-right font-bold num-tabular text-[var(--status-clear)]">
                    {formatINR(p.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
