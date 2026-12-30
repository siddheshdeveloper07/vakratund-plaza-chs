"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpDown,
  Check,
  ChevronRight,
  Download,
  LayoutGrid,
  Printer,
  Rows3,
  Rows4,
  Search,
  Table2,
} from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { matchesUnitSearch } from "@/lib/normalize";
import { formatINR } from "@/lib/format";
import { Badge, Button, Input, StatusBadge } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import type { SectionCode, UnitMatrixRow } from "@/lib/types";

type SortKey = "sort_order" | "net_balance" | "arrears_fy22_26" | "current_year_paid";

export function MasterLedgerView() {
  const {
    dataset,
    lang,
    t,
    unitTypeFilter,
    setUnitTypeFilter,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    openUnitDrawer,
  } = useAppState();

  const [compact, setCompact] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey>("sort_order");
  const [sortAsc, setSortAsc] = useState(true);
  const [mobileViewMode, setMobileViewMode] = useState<"cards" | "table">("cards");

  const filteredUnits = useMemo(() => {
    let rows = dataset.units;
    if (unitTypeFilter !== "ALL") {
      rows = rows.filter((u) => u.unit_type === unitTypeFilter);
    }
    if (statusFilter === "ZERO_PAID") rows = rows.filter((u) => u.zero_paid_fy22_26);
    else if (statusFilter === "PENDING") rows = rows.filter((u) => u.net_balance > 0);
    else if (statusFilter === "CLEAR") rows = rows.filter((u) => u.net_balance === 0);
    else if (statusFilter === "ADVANCE") rows = rows.filter((u) => u.net_balance < 0);
    else if (statusFilter === "NEEDS_CHECK") rows = rows.filter((u) => u.open_action_flags > 0);

    if (searchQuery.trim()) {
      rows = rows.filter((u) => matchesUnitSearch(searchQuery, u));
    }

    return [...rows].sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      return sortAsc ? diff : -diff;
    });
  }, [dataset.units, unitTypeFilter, statusFilter, searchQuery, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((v) => !v);
    else {
      setSortKey(key);
      setSortAsc(key === "sort_order");
    }
  };

  // Show grouped section headers + subtotals when sorted naturally
  const showSections = sortKey === "sort_order" && sortAsc;

  const groupedSections: Array<{ key: SectionCode; rows: UnitMatrixRow[] }> = useMemo(() => {
    const order: SectionCode[] = ["FLAT_101_222", "SHOP_01_34", "SHOP_35_52"];
    return order
      .map((sec) => ({
        key: sec,
        rows: filteredUnits.filter((u) => u.section_code === sec),
      }))
      .filter((g) => g.rows.length > 0);
  }, [filteredUnits]);

  const sumRows = (rows: UnitMatrixRow[]) => ({
    fy22: rows.reduce((s, r) => s + r.arrears_fy22_23, 0),
    fy23: rows.reduce((s, r) => s + r.arrears_fy23_24, 0),
    fy24: rows.reduce((s, r) => s + r.arrears_fy24_25, 0),
    fy25: rows.reduce((s, r) => s + r.arrears_fy25_26, 0),
    arr: rows.reduce((s, r) => s + r.arrears_fy22_26, 0),
    h1: rows.reduce((s, r) => s + r.demand_h1_26_27, 0),
    curr: rows.reduce((s, r) => s + r.current_year_paid, 0),
    net: rows.reduce((s, r) => s + r.net_balance, 0),
  });

  const grandSum = useMemo(() => sumRows(filteredUnits), [filteredUnits]);

  const counts = useMemo(
    () => ({
      all: dataset.units.length,
      zeroPaid: dataset.units.filter((u) => u.zero_paid_fy22_26).length,
      advance: dataset.units.filter((u) => u.net_balance < 0).length,
      clear: dataset.units.filter((u) => u.net_balance === 0).length,
      needsCheck: dataset.units.filter((u) => u.open_action_flags > 0).length,
    }),
    [dataset.units]
  );

  const cellPad = compact ? "py-2 px-2.5" : "py-3 px-3";

  const renderYearCell = (val: number, maxStandard: number) => {
    if (val === 0) {
      return <span className="text-[var(--text-muted)]/50">—</span>;
    }
    const isFull = val >= maxStandard;
    return (
      <span
        className={cn(
          "num-tabular",
          isFull ? "text-[var(--status-overdue)] font-medium" : "text-[var(--status-partial)] font-medium"
        )}
      >
        {formatINR(val)}
      </span>
    );
  };

  const renderDataRow = (u: UnitMatrixRow) => (
    <tr
      key={u.unit_code_norm}
      onClick={() => openUnitDrawer(u.unit_code_norm)}
      className={cn(
        "border-b border-[var(--border-subtle)] cursor-pointer transition-colors hover:bg-[var(--brand-accent-soft)]/50",
        u.zero_paid_fy22_26 && "bg-[var(--status-overdue-bg)]/20"
      )}
    >
      <td
        className={cn(
          cellPad,
          "sticky left-0 z-10 bg-[var(--bg-card)] border-r border-[var(--border-subtle)] font-bold text-[var(--text-primary)] whitespace-nowrap num-tabular min-w-[76px] md:min-w-[88px]",
          u.zero_paid_fy22_26 && "bg-[var(--status-overdue-bg)]/40"
        )}
      >
        <div className="flex items-center gap-1.5">
          <span>{u.unit_label_mr}</span>
          {u.zero_paid_ever && (
            <span
              className="h-1.5 w-1.5 rounded-full bg-[var(--status-overdue)] shrink-0"
              title="₹0 paid ever"
            />
          )}
        </div>
      </td>
      <td
        className={cn(
          cellPad,
          "md:sticky md:left-[88px] md:z-10 bg-[var(--bg-card)] border-r border-[var(--border-subtle)] min-w-[170px] md:min-w-[210px] max-w-[260px]",
          u.zero_paid_fy22_26 && "bg-[var(--status-overdue-bg)]/30"
        )}
      >
        <p className="truncate font-medium text-[var(--text-primary)]">
          {u.primary_owner_display_mr}
        </p>
      </td>
      <td className={cn(cellPad, "text-right whitespace-nowrap")}>{renderYearCell(u.arrears_fy22_23, 4500)}</td>
      <td className={cn(cellPad, "text-right whitespace-nowrap")}>{renderYearCell(u.arrears_fy23_24, 6000)}</td>
      <td className={cn(cellPad, "text-right whitespace-nowrap")}>{renderYearCell(u.arrears_fy24_25, 6000)}</td>
      <td className={cn(cellPad, "text-right whitespace-nowrap")}>{renderYearCell(u.arrears_fy25_26, 6000)}</td>
      <td className={cn(cellPad, "text-right whitespace-nowrap font-semibold num-tabular bg-[var(--bg-canvas)]/70")}>
        {u.arrears_fy22_26 > 0 ? formatINR(u.arrears_fy22_26) : "—"}
      </td>
      <td className={cn(cellPad, "text-right whitespace-nowrap num-tabular text-[var(--text-secondary)]")}>
        {formatINR(u.demand_h1_26_27)}
      </td>
      <td className={cn(cellPad, "text-right whitespace-nowrap num-tabular text-[var(--status-clear)] font-medium")}>
        {u.current_year_paid > 0 ? formatINR(u.current_year_paid) : "—"}
      </td>
      <td
        className={cn(
          cellPad,
          "text-right whitespace-nowrap font-bold num-tabular",
          u.net_balance < 0
            ? "text-[var(--status-advance)]"
            : u.net_balance === 0
            ? "text-[var(--status-clear)]"
            : u.zero_paid_fy22_26
            ? "text-[var(--status-overdue)]"
            : "text-[var(--text-primary)]"
        )}
      >
        {formatINR(u.net_balance)}
      </td>
      <td className={cn(cellPad, "whitespace-nowrap")}>
        <StatusBadge status={u.status} label={t.status[u.status]} />
      </td>
      <td className={cn(cellPad, "whitespace-nowrap")}>
        <div className="flex items-center gap-1">
          {u.has_claimed_paid && (
            <Badge tone="overdue">
              <AlertTriangle className="h-3 w-3" />
              जमा check
            </Badge>
          )}
          {u.has_follow_up && <Badge tone="partial">संकेत फॉलो-अप</Badge>}
          {u.has_spelling_review && <Badge tone="partial">स्पेलिंग</Badge>}
          {u.has_verified_tick && !u.has_claimed_paid && !u.has_follow_up && (
            <span className="inline-flex items-center text-[var(--status-clear)]" title="Verified ✓">
              <Check className="h-3.5 w-3.5" />
            </span>
          )}
          {u.raw_remark && u.raw_remark !== "✓" && !u.has_claimed_paid && !u.has_follow_up && (
            <span className="text-[11px] text-[var(--text-muted)] max-w-[140px] truncate">
              {u.raw_remark}
            </span>
          )}
        </div>
      </td>
    </tr>
  );

  const renderMobileCard = (u: UnitMatrixRow) => (
    <button
      key={u.unit_code_norm}
      type="button"
      onClick={() => openUnitDrawer(u.unit_code_norm)}
      className={cn(
        "w-full text-left surface-card p-3.5 transition-colors active:scale-[0.99] cursor-pointer space-y-2.5",
        u.zero_paid_fy22_26 && "border-[var(--status-overdue-border)] bg-[var(--status-overdue-bg)]/30"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-bold text-[var(--text-primary)] num-tabular">
              {u.unit_label_mr}
            </span>
            <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
              {u.unit_code_norm}
            </span>
            <StatusBadge status={u.status} label={t.status[u.status]} />
          </div>
          <p className="mt-1 text-xs font-medium text-[var(--text-secondary)] leading-snug line-clamp-2">
            {u.primary_owner_display_mr}
          </p>
        </div>
        <div className="text-right shrink-0 flex items-start gap-1">
          <div>
            <p
              className={cn(
                "text-base font-bold num-tabular leading-tight",
                u.net_balance < 0
                  ? "text-[var(--status-advance)]"
                  : u.net_balance === 0
                  ? "text-[var(--status-clear)]"
                  : u.zero_paid_fy22_26
                  ? "text-[var(--status-overdue)]"
                  : "text-[var(--text-primary)]"
              )}
            >
              {formatINR(u.net_balance)}
            </p>
            <p className="text-[10px] text-[var(--text-muted)]">
              {u.net_balance < 0 ? (lang === "mr" ? "आगाऊ" : "Advance") : lang === "mr" ? "निव्वळ बाकी" : "Net Due"}
            </p>
          </div>
          <ChevronRight className="h-4 w-4 text-[var(--text-muted)] mt-0.5 shrink-0" />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-2.5 py-2 text-[11px] num-tabular">
        <div>
          <p className="text-[10px] text-[var(--text-muted)]">{lang === "mr" ? "थकबाकी २२–२६" : "Arr. 22–26"}</p>
          <p className={cn("font-semibold", u.arrears_fy22_26 > 0 ? "text-[var(--status-overdue)]" : "text-[var(--text-muted)]")}>
            {u.arrears_fy22_26 > 0 ? formatINR(u.arrears_fy22_26) : "—"}
          </p>
        </div>
        <div>
          <p className="text-[10px] text-[var(--text-muted)]">H1 26–27</p>
          <p className="font-semibold text-[var(--text-secondary)]">{formatINR(u.demand_h1_26_27)}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-[var(--text-muted)]">{lang === "mr" ? "चालू जमा" : "Curr Paid"}</p>
          <p className="font-semibold text-[var(--status-clear)]">
            {u.current_year_paid > 0 ? formatINR(u.current_year_paid) : "—"}
          </p>
        </div>
      </div>

      {(u.has_claimed_paid || u.has_follow_up || u.has_spelling_review || (u.raw_remark && u.raw_remark !== "✓")) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {u.has_claimed_paid && (
            <Badge tone="overdue">
              <AlertTriangle className="h-3 w-3" />
              जमा check
            </Badge>
          )}
          {u.has_follow_up && <Badge tone="partial">संकेत फॉलो-अप</Badge>}
          {u.has_spelling_review && <Badge tone="partial">स्पेलिंग</Badge>}
          {u.raw_remark && u.raw_remark !== "✓" && !u.has_claimed_paid && !u.has_follow_up && (
            <span className="text-[11px] text-[var(--text-muted)] line-clamp-1">{u.raw_remark}</span>
          )}
        </div>
      )}
    </button>
  );

  const exportUrl = `/api/export/excel?type=${unitTypeFilter}&status=${statusFilter}`;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[var(--text-primary)]">
            {t.nav.ledger}
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5 num-tabular">
            {lang === "mr"
              ? `स्रोत: जुनी यादी + Sheet1 (${filteredUnits.length} / ${dataset.units.length} युनिट्स दर्शविले)`
              : `Source: जुनी यादी + Sheet1 (Showing ${filteredUnits.length} / ${dataset.units.length} units)`}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          {/* Mobile Card / Table Toggle */}
          <div className="flex md:hidden items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-0.5">
            <button
              type="button"
              onClick={() => setMobileViewMode("cards")}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer",
                mobileViewMode === "cards"
                  ? "bg-[var(--brand-primary)] text-white"
                  : "text-[var(--text-muted)]"
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              {lang === "mr" ? "कार्ड" : "Cards"}
            </button>
            <button
              type="button"
              onClick={() => setMobileViewMode("table")}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer",
                mobileViewMode === "table"
                  ? "bg-[var(--brand-primary)] text-white"
                  : "text-[var(--text-muted)]"
              )}
            >
              <Table2 className="h-3.5 w-3.5" />
              {lang === "mr" ? "तक्ता" : "Table"}
            </button>
          </div>

          <Button
            variant="secondary"
            size="sm"
            className="hidden md:inline-flex"
            onClick={() => setCompact((c) => !c)}
            title="Toggle density"
          >
            {compact ? <Rows4 className="h-3.5 w-3.5" /> : <Rows3 className="h-3.5 w-3.5" />}
            {compact ? (lang === "mr" ? "कॉम्पॅक्ट" : "Compact") : lang === "mr" ? "विस्तृत" : "Comfortable"}
          </Button>
          <a href={exportUrl}>
            <Button variant="secondary" size="sm" className="h-9 sm:h-8">
              <Download className="h-3.5 w-3.5" />
              <span className="hidden min-[380px]:inline">{t.exportExcel}</span>
            </Button>
          </a>
          <Button variant="primary" size="sm" className="hidden sm:inline-flex" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" />
            {t.printPdf}
          </Button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="no-print surface-card p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar chip-scroll pb-0.5 sm:pb-0">
          {[
            { id: "ALL" as const, label: `${t.filters.all} (${counts.all})` },
            { id: "ZERO_PAID" as const, label: `${t.filters.zeroPaid} (${counts.zeroPaid})` },
            { id: "ADVANCE" as const, label: `${t.filters.advance} (${counts.advance})` },
            { id: "CLEAR" as const, label: `${t.filters.clear} (${counts.clear})` },
            { id: "NEEDS_CHECK" as const, label: `${t.filters.needsCheck} (${counts.needsCheck})` },
          ].map((chip) => (
            <button
              key={chip.id}
              onClick={() => setStatusFilter(chip.id)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors border cursor-pointer whitespace-nowrap num-tabular",
                statusFilter === chip.id
                  ? chip.id === "ZERO_PAID"
                    ? "bg-[var(--status-overdue)] text-white border-transparent"
                    : "bg-[var(--brand-primary)] text-white border-transparent"
                  : "bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]"
              )}
            >
              {chip.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex shrink-0 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
            {(["ALL", "FLAT", "SHOP"] as const).map((type) => (
              <button
                key={type}
                onClick={() => setUnitTypeFilter(type)}
                className={cn(
                  "rounded-md px-2.5 py-1.5 sm:py-1 text-xs font-medium cursor-pointer whitespace-nowrap",
                  unitTypeFilter === type
                    ? "bg-[var(--bg-card)] text-[var(--brand-primary)] shadow-xs"
                    : "text-[var(--text-muted)]"
                )}
              >
                {type === "ALL" ? t.filters.all : type === "FLAT" ? t.filters.flats : t.filters.shops}
              </button>
            ))}
          </div>

          <div className="relative flex-1 min-w-0 sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={lang === "mr" ? "201, दु/२७, राणे..." : "201, दु/27, Rane..."}
              className="pl-8 h-9 sm:h-8 text-sm sm:text-xs"
            />
          </div>
        </div>
      </div>

      {/* Mobile Native Card List */}
      <div className={cn("no-print space-y-2.5 md:hidden", mobileViewMode !== "cards" && "hidden")}>
        {/* Quick mobile sort bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-[11px]">
          <span className="text-[var(--text-muted)] shrink-0 pr-1">
            {lang === "mr" ? "क्रम:" : "Sort:"}
          </span>
          {(
            [
              { key: "sort_order" as SortKey, label: lang === "mr" ? "क्रमानुसार" : "Default" },
              { key: "net_balance" as SortKey, label: lang === "mr" ? "निव्वळ बाकी" : "Net Due" },
              { key: "arrears_fy22_26" as SortKey, label: lang === "mr" ? "थकबाकी" : "Arrears" },
              { key: "current_year_paid" as SortKey, label: lang === "mr" ? "चालू जमा" : "Curr Paid" },
            ]
          ).map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => handleSort(s.key)}
              className={cn(
                "shrink-0 inline-flex items-center gap-1 rounded-md border px-2 py-1 font-medium cursor-pointer",
                sortKey === s.key
                  ? "bg-[var(--brand-accent-soft)] text-[var(--brand-primary)] border-[var(--brand-accent-border)]"
                  : "bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-subtle)]"
              )}
            >
              {s.label}
              {sortKey === s.key && <ArrowUpDown className="h-3 w-3" />}
            </button>
          ))}
        </div>

        {filteredUnits.length === 0 ? (
          <div className="surface-card py-12 text-center text-sm text-[var(--text-muted)]">
            {lang === "mr" ? "फिल्टरनुसार कोणतेही युनिट आढळले नाही" : "No units match the selected filters"}
          </div>
        ) : showSections ? (
          groupedSections.map((group) => {
            const sub = sumRows(group.rows);
            return (
              <div key={group.key} className="space-y-2">
                <div className="flex items-center justify-between rounded-xl bg-[var(--brand-accent-soft)] border border-[var(--brand-accent-border)] px-3 py-2 text-xs font-bold text-[var(--brand-primary)]">
                  <span>
                    {t.sections[group.key]} ({group.rows.length})
                  </span>
                  <span className="num-tabular">{formatINR(sub.net)}</span>
                </div>
                {group.rows.map(renderMobileCard)}
              </div>
            );
          })
        ) : (
          filteredUnits.map(renderMobileCard)
        )}

        {filteredUnits.length > 0 && (
          <div className="rounded-xl bg-[var(--brand-primary)] text-white p-4 space-y-2 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold opacity-90">
                {t.sections.GRAND_TOTAL} ({filteredUnits.length})
              </span>
              <span className="text-lg font-bold num-tabular">{formatINR(grandSum.net)}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/20 text-[11px] num-tabular">
              <div>
                <p className="opacity-75">{lang === "mr" ? "थकबाकी" : "Arrears"}</p>
                <p className="font-semibold">{formatINR(grandSum.arr)}</p>
              </div>
              <div>
                <p className="opacity-75">H1 26–27</p>
                <p className="font-semibold">{formatINR(grandSum.h1)}</p>
              </div>
              <div className="text-right">
                <p className="opacity-75">{lang === "mr" ? "चालू जमा" : "Curr Paid"}</p>
                <p className="font-semibold">{formatINR(grandSum.curr)}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Sticky Ledger Table (Desktop always + Mobile when toggled + Print) */}
      <div className={cn("surface-card overflow-hidden", mobileViewMode === "cards" && "hidden md:block print:block")}>
        <div className="overflow-x-auto ledger-scroll">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                <th
                  onClick={() => handleSort("sort_order")}
                  className="sticky left-0 z-20 bg-[var(--bg-subtle)] border-r border-[var(--border-subtle)] px-2.5 py-2.5 text-left font-semibold whitespace-nowrap min-w-[76px] md:min-w-[88px] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1">
                    {t.table.unit}
                    <ArrowUpDown className="h-3 w-3 opacity-60" />
                  </span>
                </th>
                <th className="md:sticky md:left-[88px] md:z-20 bg-[var(--bg-subtle)] border-r border-[var(--border-subtle)] px-2.5 py-2.5 text-left font-semibold whitespace-nowrap min-w-[170px] md:min-w-[210px]">
                  {t.table.owner}
                </th>
                <th className="px-2.5 py-2.5 text-right font-semibold whitespace-nowrap">{t.table.fy22_23}</th>
                <th className="px-2.5 py-2.5 text-right font-semibold whitespace-nowrap">{t.table.fy23_24}</th>
                <th className="px-2.5 py-2.5 text-right font-semibold whitespace-nowrap">{t.table.fy24_25}</th>
                <th className="px-2.5 py-2.5 text-right font-semibold whitespace-nowrap">{t.table.fy25_26}</th>
                <th
                  onClick={() => handleSort("arrears_fy22_26")}
                  className="px-2.5 py-2.5 text-right font-semibold whitespace-nowrap cursor-pointer"
                >
                  <span className="inline-flex items-center justify-end gap-1">
                    {t.table.arrearsTotal}
                    <ArrowUpDown className="h-3 w-3 opacity-60" />
                  </span>
                </th>
                <th className="px-2.5 py-2.5 text-right font-semibold whitespace-nowrap">{t.table.h1Current}</th>
                <th
                  onClick={() => handleSort("current_year_paid")}
                  className="px-2.5 py-2.5 text-right font-semibold whitespace-nowrap cursor-pointer"
                >
                  <span className="inline-flex items-center justify-end gap-1">
                    {t.table.currPaid}
                    <ArrowUpDown className="h-3 w-3 opacity-60" />
                  </span>
                </th>
                <th
                  onClick={() => handleSort("net_balance")}
                  className="px-2.5 py-2.5 text-right font-semibold whitespace-nowrap cursor-pointer"
                >
                  <span className="inline-flex items-center justify-end gap-1">
                    {t.table.netBalance}
                    <ArrowUpDown className="h-3 w-3 opacity-60" />
                  </span>
                </th>
                <th className="px-2.5 py-2.5 text-left font-semibold whitespace-nowrap">{t.table.status}</th>
                <th className="px-2.5 py-2.5 text-left font-semibold whitespace-nowrap">{t.table.remarks}</th>
              </tr>
            </thead>
            <tbody>
              {filteredUnits.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-sm text-[var(--text-muted)]">
                    {lang === "mr" ? "फिल्टरनुसार कोणतेही युनिट आढळले नाही" : "No units match the selected filters"}
                  </td>
                </tr>
              ) : showSections ? (
                groupedSections.map((group) => {
                  const sub = sumRows(group.rows);
                  return (
                    <React.Fragment key={group.key}>
                      <tr className="bg-[var(--brand-accent-soft)] border-b border-[var(--brand-accent-border)]">
                        <td
                          colSpan={12}
                          className="px-3 py-2 text-xs font-bold text-[var(--brand-primary)]"
                        >
                          {t.sections[group.key]} · {group.rows.length}{" "}
                          {lang === "mr" ? "युनिट्स" : "units"}
                        </td>
                      </tr>
                      {group.rows.map(renderDataRow)}
                      {/* Section Subtotal Row */}
                      <tr className="border-b-2 border-[var(--border-strong)] bg-[var(--bg-subtle)]/80 font-bold text-[var(--text-primary)]">
                        <td colSpan={2} className="px-3 py-2 text-xs">
                          {lang === "mr" ? "विभाग उप-बेरीज" : "Section Subtotal"} — {t.sections[group.key]}
                        </td>
                        <td className="px-2.5 py-2 text-right num-tabular">{formatINR(sub.fy22)}</td>
                        <td className="px-2.5 py-2 text-right num-tabular">{formatINR(sub.fy23)}</td>
                        <td className="px-2.5 py-2 text-right num-tabular">{formatINR(sub.fy24)}</td>
                        <td className="px-2.5 py-2 text-right num-tabular">{formatINR(sub.fy25)}</td>
                        <td className="px-2.5 py-2 text-right num-tabular">{formatINR(sub.arr)}</td>
                        <td className="px-2.5 py-2 text-right num-tabular">{formatINR(sub.h1)}</td>
                        <td className="px-2.5 py-2 text-right num-tabular text-[var(--status-clear)]">
                          {formatINR(sub.curr)}
                        </td>
                        <td className="px-2.5 py-2 text-right num-tabular text-[var(--brand-primary)]">
                          {formatINR(sub.net)}
                        </td>
                        <td colSpan={2} />
                      </tr>
                    </React.Fragment>
                  );
                })
              ) : (
                filteredUnits.map(renderDataRow)
              )}

              {/* Grand Total Footer */}
              {filteredUnits.length > 0 && (
                <tr className="bg-[var(--brand-primary)] text-white font-bold">
                  <td colSpan={2} className="px-3 py-3 text-xs">
                    {t.sections.GRAND_TOTAL} ({filteredUnits.length} {lang === "mr" ? "युनिट्स" : "units"})
                  </td>
                  <td className="px-2.5 py-3 text-right num-tabular">{formatINR(grandSum.fy22)}</td>
                  <td className="px-2.5 py-3 text-right num-tabular">{formatINR(grandSum.fy23)}</td>
                  <td className="px-2.5 py-3 text-right num-tabular">{formatINR(grandSum.fy24)}</td>
                  <td className="px-2.5 py-3 text-right num-tabular">{formatINR(grandSum.fy25)}</td>
                  <td className="px-2.5 py-3 text-right num-tabular">{formatINR(grandSum.arr)}</td>
                  <td className="px-2.5 py-3 text-right num-tabular">{formatINR(grandSum.h1)}</td>
                  <td className="px-2.5 py-3 text-right num-tabular">{formatINR(grandSum.curr)}</td>
                  <td className="px-2.5 py-3 text-right num-tabular text-sm">{formatINR(grandSum.net)}</td>
                  <td colSpan={2} />
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
