"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, IndianRupee, Printer, X } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { Button, Input, Label, Select, Textarea } from "@/components/ui/primitives";
import { formatDate, formatINR } from "@/lib/format";
import { BILLING_PERIODS } from "@/lib/i18n";
import type { PaymentMode, PaymentRecord } from "@/lib/types";

export function RecordPaymentModal() {
  const { paymentModalUnit, closePaymentModal, dataset, recordPayment, lang } = useAppState();
  const [unitCode, setUnitCode] = useState("");
  const [amount, setAmount] = useState("3000");
  const [paymentDate, setPaymentDate] = useState("2026-12-29");
  const [mode, setMode] = useState<PaymentMode>("UPI");
  const [period, setPeriod] = useState<string>("H1_26_27");
  const [receiptNo, setReceiptNo] = useState("");
  const [bankRef, setBankRef] = useState("");
  const [remarks, setRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<PaymentRecord | null>(null);

  useEffect(() => {
    if (paymentModalUnit) {
      setUnitCode(
        paymentModalUnit === "__SELECT__"
          ? dataset.units[0]?.unit_code_norm || ""
          : paymentModalUnit
      );
      setReceiptNo(`RCP-${Date.now().toString().slice(-6)}`);
      setReceipt(null);
      setAmount("3000");
      setBankRef("");
      setRemarks("");
    }
  }, [paymentModalUnit, dataset.units]);

  useEffect(() => {
    if (!paymentModalUnit) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [paymentModalUnit]);

  if (!paymentModalUnit) return null;

  const selectedUnit = dataset.units.find((u) => u.unit_code_norm === unitCode);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmt = Number(amount);
    if (!unitCode || !Number.isFinite(numericAmt) || numericAmt <= 0) return;
    setSubmitting(true);
    const saved = await recordPayment({
      unit_code_norm: unitCode,
      amount: numericAmt,
      payment_date: paymentDate,
      mode,
      billing_period_code: period === "ADVANCE" ? null : period,
      receipt_no: receiptNo.trim() || `RCP-${Date.now().toString().slice(-6)}`,
      bank_ref: bankRef.trim() || undefined,
      remarks: remarks.trim() || undefined,
      is_advance: period === "ADVANCE",
    });
    setSubmitting(false);
    if (saved) setReceipt(saved);
  };

  return (
    <AnimatePresence>
      <div
        className="no-print fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-slate-950/45 p-0 sm:p-4 backdrop-blur-[2px]"
        onClick={closePaymentModal}
      >
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.98 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => e.stopPropagation()}
          className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-2xl sm:rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-[var(--shadow-elevated)] overflow-hidden"
        >
          {/* Mobile sheet grab handle */}
          <div className="sm:hidden flex justify-center pt-2 pb-1 shrink-0">
            <span className="h-1 w-10 rounded-full bg-[var(--border-strong)]" />
          </div>

          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 sm:px-5 py-3.5 sm:py-4 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-accent-soft)] text-[var(--brand-primary)]">
                <IndianRupee className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-[var(--text-primary)] truncate">
                  {receipt
                    ? lang === "mr"
                      ? "जमा पावती तयार"
                      : "Receipt Generated"
                    : lang === "mr"
                    ? "नवीन जमा नोंदवा"
                    : "Record New Payment"}
                </h3>
                <p className="text-xs text-[var(--text-muted)] truncate">
                  {lang === "mr"
                    ? "तात्काळ लेजर पुनर्गणना व ऑडिट नोंद"
                    : "Live ledger recalculation & audit trail"}
                </p>
              </div>
            </div>
            <button
              onClick={closePaymentModal}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {receipt ? (
            <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 pb-safe space-y-4">
              <div className="rounded-xl border border-[var(--status-clear-border)] bg-[var(--status-clear-bg)] p-4">
                <div className="flex items-center gap-2 text-[var(--status-clear)] font-semibold text-sm">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>
                    {lang === "mr" ? "वक्रतुंड प्लाझा CHS लि. — अधिकृत जमा पावती" : "Vakratund Plaza CHS Ltd. — Payment Receipt"}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-xs">
                  <span className="text-[var(--text-secondary)]">Receipt No:</span>
                  <span className="font-mono font-semibold text-right break-all">{receipt.receipt_no}</span>
                  <span className="text-[var(--text-secondary)]">Unit:</span>
                  <span className="font-semibold text-right">{receipt.unit_label_mr} ({receipt.unit_code_norm})</span>
                  <span className="text-[var(--text-secondary)]">Owner:</span>
                  <span className="font-medium text-right break-words">{receipt.owner_display_mr}</span>
                  <span className="text-[var(--text-secondary)]">Date / Mode:</span>
                  <span className="text-right">{formatDate(receipt.payment_date, lang)} · {receipt.mode}</span>
                  <span className="text-[var(--text-secondary)] font-semibold pt-2 border-t border-[var(--status-clear-border)]">Amount Paid:</span>
                  <span className="font-bold text-base num-tabular text-[var(--status-clear)] text-right pt-2 border-t border-[var(--status-clear-border)]">
                    {formatINR(receipt.amount)}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:flex sm:justify-end gap-2">
                <Button variant="secondary" size="lg" className="sm:h-9 sm:px-3.5 sm:text-sm" onClick={() => window.print()}>
                  <Printer className="h-4 w-4" />
                  {lang === "mr" ? "पावती प्रिंट" : "Print"}
                </Button>
                <Button variant="primary" size="lg" className="sm:h-9 sm:px-3.5 sm:text-sm" onClick={closePaymentModal}>
                  {lang === "mr" ? "पूर्ण" : "Done"}
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-1 flex-col min-h-0">
              <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="pay-unit">{lang === "mr" ? "फ्लॅट / दुकान निवडा" : "Select Unit"}</Label>
                <Select
                  id="pay-unit"
                  value={unitCode}
                  onChange={(e) => setUnitCode(e.target.value)}
                >
                  {dataset.units.map((u) => (
                    <option key={u.unit_code_norm} value={u.unit_code_norm}>
                      {u.unit_label_mr} ({u.unit_code_norm}) — {u.primary_owner_display_mr} [{formatINR(u.net_balance)}]
                    </option>
                  ))}
                </Select>
                {selectedUnit && (
                  <p className="text-[11px] text-[var(--text-muted)] num-tabular">
                    {lang === "mr" ? "सध्याची निव्वळ बाकी" : "Current Net Due"}:{" "}
                    <strong className="text-[var(--text-primary)]">{formatINR(selectedUnit.net_balance)}</strong>
                    {" → "}
                    {lang === "mr" ? "जमानंतर" : "After Payment"}:{" "}
                    <strong className="text-[var(--brand-primary)]">
                      {formatINR(selectedUnit.net_balance - (Number(amount) || 0))}
                    </strong>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="pay-amount">{lang === "mr" ? "रक्कम (₹)" : "Amount (₹)"}</Label>
                  <Input
                    id="pay-amount"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    step="1"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="num-tabular font-semibold"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pay-date">{lang === "mr" ? "तारीख" : "Payment Date"}</Label>
                  <Input
                    id="pay-date"
                    type="date"
                    required
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="pay-mode">{lang === "mr" ? "माध्यम" : "Payment Mode"}</Label>
                  <Select
                    id="pay-mode"
                    value={mode}
                    onChange={(e) => setMode(e.target.value as PaymentMode)}
                  >
                    <option value="UPI">UPI</option>
                    <option value="BANK">Bank Transfer (NEFT/IMPS)</option>
                    <option value="CASH">Cash</option>
                    <option value="CHEQUE">Cheque</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pay-period">{lang === "mr" ? "आर्थिक वर्ष / आगाऊ" : "FY Allocation"}</Label>
                  <Select
                    id="pay-period"
                    value={period}
                    onChange={(e) => setPeriod(e.target.value)}
                  >
                    {BILLING_PERIODS.map((bp) => (
                      <option key={bp.code} value={bp.code}>
                        {bp.short_label}
                      </option>
                    ))}
                    <option value="ADVANCE">
                      {lang === "mr" ? "आगाऊ जमा (Advance Credit)" : "Advance Credit"}
                    </option>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="pay-receipt">{lang === "mr" ? "पावती क्रमांक" : "Receipt No."}</Label>
                  <Input
                    id="pay-receipt"
                    required
                    value={receiptNo}
                    onChange={(e) => setReceiptNo(e.target.value)}
                    className="font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pay-ref">{lang === "mr" ? "बँक / UTR संदर्भ" : "Bank / UTR Ref"}</Label>
                  <Input
                    id="pay-ref"
                    placeholder="Optional"
                    value={bankRef}
                    onChange={(e) => setBankRef(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pay-remarks">{lang === "mr" ? "शेरा" : "Remarks"}</Label>
                <Textarea
                  id="pay-remarks"
                  placeholder={lang === "mr" ? "उदा. GPay द्वारे जमा" : "e.g., Paid via GPay"}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                />
              </div>
              </div>

              <div className="shrink-0 grid grid-cols-2 sm:flex sm:justify-end gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 sm:px-5 pt-3 pb-safe sm:py-3.5">
                <Button type="button" variant="secondary" size="lg" className="sm:h-9 sm:px-3.5 sm:text-sm" onClick={closePaymentModal}>
                  {lang === "mr" ? "रद्द करा" : "Cancel"}
                </Button>
                <Button type="submit" variant="primary" size="lg" className="sm:h-9 sm:px-3.5 sm:text-sm" disabled={submitting}>
                  {submitting
                    ? lang === "mr"
                      ? "जतन होत आहे..."
                      : "Saving..."
                    : lang === "mr"
                    ? "जमा नोंदवा"
                    : "Save Payment"}
                </Button>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
