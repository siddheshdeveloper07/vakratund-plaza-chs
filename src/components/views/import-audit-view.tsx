"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  History,
  ShieldAlert,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import { useAppState } from "@/components/providers/app-state-provider";
import { formatDate, formatINR, formatVarianceINR } from "@/lib/format";
import { Badge, Button } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import type { ImportDiffRow } from "@/app/api/import/preview/route";

interface PreviewResponse {
  summary: {
    fileName: string;
    sheetUsed: string;
    allSheets: string[];
    hasRetiredSheetWarning: boolean;
    totalUploadedUnits: number;
    added: number;
    modified: number;
    missing: number;
    unchanged: number;
    formulaWarnings: string[];
  };
  diffs: ImportDiffRow[];
}

export function ImportAuditView() {
  const { dataset, lang, t } = useAppState();
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [expandedAudit, setExpandedAudit] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setLoading(true);
    setPreview(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/import/preview", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Upload failed");
      } else {
        setPreview(data);
        toast.success(`Parsed ${data.summary.totalUploadedUnits} units from "${data.summary.sheetUsed}"`);
      }
    } catch {
      toast.error("Failed to analyze Excel file");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight">{t.nav.importAudit}</h1>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">
          {lang === "mr"
            ? "Excel अपलोड डिफ प्रिव्ह्यू, १५ पडताळणी तपासण्या आणि अपरिवर्तनीय ऑडिट लॉग"
            : "Excel upload diff preview, 15 reconciliation assertions, and immutable audit trail"}
        </p>
      </div>

      {/* Drag-and-Drop Uploader */}
      <div className="surface-card p-4 sm:p-5 space-y-4">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const f = e.dataTransfer.files?.[0];
            if (f) handleFile(f);
          }}
          className={cn(
            "flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 sm:p-8 text-center transition-colors",
            dragging
              ? "border-[var(--brand-primary)] bg-[var(--brand-accent-soft)]"
              : "border-[var(--border-strong)] bg-[var(--bg-canvas)]"
          )}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-accent-soft)] text-[var(--brand-primary)] mb-3">
            <UploadCloud className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold">
            {lang === "mr"
              ? "सुधारित Excel (.xlsx) फाईल येथे ड्रॉप करा"
              : "Drop updated Excel (.xlsx) register here"}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)] max-w-md">
            {lang === "mr"
              ? "सिस्टम फक्त 'जुनी यादी' वाचेल आणि 'थकबाकीची यादी (संपूर्ण)' आपोआप दुर्लक्षित करेल. बदलांचा प्रिव्ह्यू आधी दाखवला जाईल."
              : "Parser reads 'जुनी यादी' and automatically warns/ignores retired sheet 'थकबाकीची यादी (संपूर्ण)'. Nothing is written without Secretary confirmation."}
          </p>
          <label className="mt-4">
            <input
              type="file"
              accept=".xlsx"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
            <span className="inline-flex h-10 sm:h-9 cursor-pointer items-center gap-2 rounded-lg bg-[var(--brand-primary)] px-4 text-xs font-medium text-white hover:bg-[var(--brand-primary-hover)]">
              <FileSpreadsheet className="h-4 w-4" />
              {loading ? "Analyzing..." : lang === "mr" ? ".xlsx फाईल निवडा" : "Choose .xlsx File"}
            </span>
          </label>
        </div>

        {/* Diff Preview Results */}
        {preview && (
          <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge tone="brand">{preview.summary.sheetUsed}</Badge>
                <Badge tone="clear">{preview.summary.unchanged} unchanged</Badge>
                <Badge tone="partial">{preview.summary.modified} modified</Badge>
                <Badge tone="advance">{preview.summary.added} added</Badge>
                <Badge tone="overdue">{preview.summary.missing} missing</Badge>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() =>
                  toast.info(
                    "Connect Supabase in .env.local and run Secretary confirmation to commit imported diffs permanently."
                  )
                }
              >
                {lang === "mr" ? "बदल मंजूर करा (Commit)" : "Confirm & Commit Import"}
              </Button>
            </div>

            {preview.summary.hasRetiredSheetWarning && (
              <div className="flex items-start gap-2 rounded-xl border border-[var(--status-partial-border)] bg-[var(--status-partial-bg)] p-3 text-xs text-[var(--status-partial)]">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Detected retired sheet <strong>थकबाकीची यादी (संपूर्ण)</strong> inside workbook — strictly ignored per authoritative rule.
                </span>
              </div>
            )}

            <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-subtle)]">
                    <th className="py-2 px-3 text-left">Unit</th>
                    <th className="py-2 px-3 text-left">Owner</th>
                    <th className="py-2 px-3 text-left">Change</th>
                    <th className="py-2 px-3 text-right">Master Due</th>
                    <th className="py-2 px-3 text-right">Uploaded Due</th>
                    <th className="py-2 px-3 text-right">Delta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {preview.diffs
                    .filter((d) => d.change_type !== "UNCHANGED")
                    .slice(0, 40)
                    .map((d) => (
                      <tr key={d.unit_code_norm}>
                        <td className="py-2 px-3 font-semibold">{d.unit_label_mr}</td>
                        <td className="py-2 px-3 truncate max-w-[200px]">{d.owner_mr}</td>
                        <td className="py-2 px-3">
                          <Badge
                            tone={
                              d.change_type === "MODIFIED"
                                ? "partial"
                                : d.change_type === "ADDED"
                                ? "advance"
                                : "overdue"
                            }
                          >
                            {d.change_type}
                          </Badge>
                        </td>
                        <td className="py-2 px-3 text-right num-tabular">
                          {d.old_net_balance !== null ? formatINR(d.old_net_balance) : "—"}
                        </td>
                        <td className="py-2 px-3 text-right num-tabular">
                          {d.new_net_balance !== null ? formatINR(d.new_net_balance) : "—"}
                        </td>
                        <td className="py-2 px-3 text-right font-semibold num-tabular">
                          {formatVarianceINR(d.delta)}
                        </td>
                      </tr>
                    ))}
                  {preview.diffs.every((d) => d.change_type === "UNCHANGED") && (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-[var(--status-clear)] font-medium">
                        ✅ 100% exact match — zero discrepancies vs. master register!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Authoritative Reconciliation Scorecard */}
      {dataset.reconciliationChecks.length > 0 && (
        <div className="surface-card overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 sm:px-5 py-3.5">
            <h2 className="text-sm font-semibold">
              {lang === "mr" ? "डेटा पडताळणी तपासण्या (Reconciliation Assertions)" : "Reconciliation Assertions"}
            </h2>
            <Badge tone="clear" className="shrink-0">
              {dataset.reconciliationChecks.filter((c) => c.passed).length} / {dataset.reconciliationChecks.length} Passed
            </Badge>
          </div>
          {/* Mobile stacked assertions */}
          <div className="sm:hidden divide-y divide-[var(--border-subtle)]">
            {dataset.reconciliationChecks.map((c) => (
              <div key={c.name} className="p-3.5 space-y-1.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium text-[var(--text-primary)]">{c.name}</p>
                  {c.passed ? (
                    <Badge tone="clear" className="shrink-0">
                      <CheckCircle2 className="h-3 w-3" />
                      PASS
                    </Badge>
                  ) : (
                    <Badge tone="overdue" className="shrink-0">
                      <AlertTriangle className="h-3 w-3" />
                      FAIL
                    </Badge>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                  <div className="text-[var(--text-muted)]">Exp: {c.expected}</div>
                  <div className="text-right">Act: {c.actual}</div>
                </div>
              </div>
            ))}
          </div>
          {/* Desktop table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                  <th className="py-2 px-4 text-left">Assertion</th>
                  <th className="py-2 px-4 text-left">Expected</th>
                  <th className="py-2 px-4 text-left">Actual</th>
                  <th className="py-2 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {dataset.reconciliationChecks.map((c) => (
                  <tr key={c.name}>
                    <td className="py-2 px-4 font-medium">{c.name}</td>
                    <td className="py-2 px-4 font-mono text-[var(--text-muted)]">{c.expected}</td>
                    <td className="py-2 px-4 font-mono">{c.actual}</td>
                    <td className="py-2 px-4 text-right">
                      {c.passed ? (
                        <Badge tone="clear">
                          <CheckCircle2 className="h-3 w-3" />
                          PASS
                        </Badge>
                      ) : (
                        <Badge tone="overdue">
                          <AlertTriangle className="h-3 w-3" />
                          FAIL
                        </Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Immutable Audit Log */}
      <div className="surface-card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-4 sm:px-5 py-3.5">
          <History className="h-4 w-4 text-[var(--brand-primary)]" />
          <h2 className="text-sm font-semibold">
            {lang === "mr" ? "अपरिवर्तनीय ऑडिट लॉग (Audit Trail)" : "Immutable Audit Log"} ({dataset.auditLogs.length})
          </h2>
        </div>
        <div className="divide-y divide-[var(--border-subtle)]">
          {dataset.auditLogs.map((log) => {
            const isOpen = expandedAudit === log.id;
            return (
              <div key={log.id} className="px-4 sm:px-5 py-3">
                <button
                  onClick={() => setExpandedAudit(isOpen ? null : log.id)}
                  className="flex w-full flex-col sm:flex-row sm:items-center justify-between gap-2 text-left text-xs cursor-pointer"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      tone={
                        log.action === "INSERT"
                          ? "clear"
                          : log.action === "DELETE"
                          ? "overdue"
                          : log.action === "VERIFY"
                          ? "advance"
                          : "brand"
                      }
                    >
                      {log.action}
                    </Badge>
                    <span className="font-mono font-semibold text-[var(--text-primary)]">
                      {log.table_name}
                    </span>
                    <span className="text-[var(--text-muted)]">· {log.actor_email}</span>
                  </div>
                  <span className="text-[var(--text-muted)] num-tabular">
                    {formatDate(log.created_at, lang)}
                  </span>
                </button>
                {isOpen && (
                  <div className="mt-2.5 grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] font-mono">
                    <pre className="rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-2.5 overflow-auto max-h-48 whitespace-pre-wrap break-words">
                      OLD: {JSON.stringify(log.old_data, null, 2)}
                    </pre>
                    <pre className="rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-2.5 overflow-auto max-h-48 whitespace-pre-wrap break-words">
                      NEW: {JSON.stringify(log.new_data, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
