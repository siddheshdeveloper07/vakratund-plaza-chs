"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  Landmark,
  ReceiptText,
  TrendingDown,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAppState } from "@/components/providers/app-state-provider";
import { formatINR, formatVarianceINR, percent } from "@/lib/format";
import { Badge, Button } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export function OverviewView() {
  const { dataset, lang, t, openUnitDrawer, openPaymentModal, toggleFlagResolved, setStatusFilter } =
    useAppState();

  const gt = dataset.sectionTotals.GRAND_TOTAL;
  const flats = dataset.sectionTotals.FLAT_101_222;
  const shop1 = dataset.sectionTotals.SHOP_01_34;
  const shop2 = dataset.sectionTotals.SHOP_35_52;
  const shopsNet = shop1.net_balance + shop2.net_balance;
  const zp = dataset.zeroPaidSummary;

  const advanceUnits = useMemo(
    () => dataset.units.filter((u) => u.net_balance < 0),
    [dataset.units]
  );
  const advanceTotal = advanceUnits.reduce((s, u) => s + u.net_balance, 0);

  const pbVarVsMar26 = dataset.passbook.total_inflow - gt.paid_fy22_26;
  const pbVarVsTotal = dataset.passbook.total_inflow - gt.total_paid;

  // FY-wise chart data
  const fyChartData = useMemo(() => {
    const units = dataset.units;
    const sum = (fn: (u: (typeof units)[number]) => number) =>
      units.reduce((s, u) => s + fn(u), 0);
    return [
      {
        period: "FY22-23",
        arrears: sum((u) => u.arrears_fy22_23),
        collected: sum((u) => u.paid_fy22_23),
      },
      {
        period: "FY23-24",
        arrears: sum((u) => u.arrears_fy23_24),
        collected: sum((u) => u.paid_fy23_24),
      },
      {
        period: "FY24-25",
        arrears: sum((u) => u.arrears_fy24_25),
        collected: sum((u) => u.paid_fy24_25),
      },
      {
        period: "FY25-26",
        arrears: sum((u) => u.arrears_fy25_26),
        collected: sum((u) => u.paid_fy25_26),
      },
      {
        period: "H1 26-27",
        arrears: Math.max(0, gt.billed_h1_26_27 - gt.current_year_paid),
        collected: gt.current_year_paid,
      },
    ];
  }, [dataset.units, gt.billed_h1_26_27, gt.current_year_paid]);

  const shareData = [
    {
      name: lang === "mr" ? "फ्लॅट्स (101–222)" : "Flats (101–222)",
      value: flats.net_balance,
      color: "#1E3A8A",
    },
    {
      name: lang === "mr" ? "दुकाने (दु/01–34)" : "Shops (दु/01–34)",
      value: shop1.net_balance,
      color: "#2563EB",
    },
    {
      name: lang === "mr" ? "दुकाने (दु/35–52)" : "Shops (दु/35–52)",
      value: shop2.net_balance,
      color: "#0284C7",
    },
  ];

  const topDefaulters = dataset.owners.slice(0, 5);
  const actionFlags = useMemo(
    () =>
      dataset.flags.filter((f) =>
        ["CLAIMED_PAID", "FOLLOW_UP", "SPELLING_REVIEW", "DISPUTE"].includes(f.flag_type)
      ),
    [dataset.flags]
  );
  const openActionFlags = actionFlags.filter((f) => !f.is_resolved);

  const kpis = [
    {
      title: t.kpi.grossBilled,
      value: formatINR(gt.gross_billed),
      sub: t.kpi.grossBilledSub,
      icon: ReceiptText,
      accent: "text-[var(--brand-primary)] bg-[var(--brand-accent-soft)]",
      borderHover: "hover:border-[var(--brand-accent-border)]",
      badge: `${gt.unit_count} units`,
      badgeTone: "brand" as const,
    },
    {
      title: t.kpi.totalCollected,
      value: formatINR(gt.total_paid),
      sub: `${formatINR(gt.paid_fy22_26)} FY22–26 + ${formatINR(gt.current_year_paid)} curr`,
      icon: Wallet,
      accent: "text-[var(--status-clear)] bg-[var(--status-clear-bg)]",
      borderHover: "hover:border-[var(--status-clear-border)]",
      badge: `${percent(gt.total_paid, gt.gross_billed)}%`,
      badgeTone: "clear" as const,
    },
    {
      title: t.kpi.netOutstanding,
      value: formatINR(gt.net_balance),
      sub: `${gt.pending_count} pending · ${gt.clear_count} clear · ${gt.advance_count} adv`,
      icon: TrendingDown,
      accent: "text-[var(--status-partial)] bg-[var(--status-partial-bg)]",
      borderHover: "hover:border-[var(--status-partial-border)]",
      badge: `${percent(gt.net_balance, gt.gross_billed)}%`,
      badgeTone: "partial" as const,
    },
    {
      title: t.kpi.zeroPaidAlert,
      value: `${zp.zero_paid_fy22_26_units} ${lang === "mr" ? "युनिट्स" : "units"}`,
      sub: `${formatINR(zp.combined_zero_paid_exposure)} (${percent(zp.combined_zero_paid_exposure, gt.net_balance)}%)`,
      icon: AlertOctagon,
      accent: "text-[var(--status-overdue)] bg-[var(--status-overdue-bg)]",
      borderHover: "hover:border-[var(--status-overdue-border)]",
      badge: `${zp.zero_paid_ever_units} ₹0 ever`,
      badgeTone: "overdue" as const,
      href: "/ledger?status=ZERO_PAID",
      onClick: () => setStatusFilter("ZERO_PAID"),
    },
    {
      title: t.kpi.advanceCredits,
      value: formatINR(advanceTotal),
      sub: advanceUnits.map((u) => u.unit_label_mr).join(", ") || "—",
      icon: CreditCard,
      accent: "text-[var(--status-advance)] bg-[var(--status-advance-bg)]",
      borderHover: "hover:border-[var(--status-advance-border)]",
      badge: `${advanceUnits.length} units`,
      badgeTone: "advance" as const,
    },
    {
      title: t.kpi.passbookVariance,
      value: formatINR(dataset.passbook.total_inflow),
      sub: `${formatVarianceINR(pbVarVsMar26)} vs Mar26 · ${formatVarianceINR(pbVarVsTotal)} vs Total`,
      icon: Landmark,
      accent: "text-[var(--brand-primary)] bg-[var(--bg-subtle)]",
      borderHover: "hover:border-[var(--border-strong)]",
      badge: "C94",
      badgeTone: "neutral" as const,
      href: "/collections",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl lg:text-2xl font-bold tracking-tight text-[var(--text-primary)] leading-snug">
            {dataset.societyNameMr}
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-[var(--text-muted)]">
            {dataset.societyNameEn} · {t.periodBadge} ·{" "}
            <span className="num-tabular">{dataset.distinctOwnerCount}</span>{" "}
            {lang === "mr" ? "भिन्न मालक नोंदी" : "distinct owner records"}
          </p>
        </div>
        <div className="no-print grid grid-cols-2 sm:flex items-center gap-2">
          <Button variant="primary" size="md" className="h-10 sm:h-9 w-full sm:w-auto justify-center" onClick={() => openPaymentModal()}>
            <IndianRupee className="h-4 w-4 shrink-0" />
            <span className="truncate">{t.actions.recordPayment}</span>
          </Button>
          <Link href="/ledger" className="w-full sm:w-auto">
            <Button variant="secondary" size="md" className="h-10 sm:h-9 w-full sm:w-auto justify-center">
              <span className="truncate">{t.nav.ledger}</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </Button>
          </Link>
        </div>
      </div>

      {/* 6 Executive KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          const cardInner = (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, delay: idx * 0.015 }}
              className={cn(
                "surface-card p-3 sm:p-4 transition-colors h-full flex flex-col justify-between",
                kpi.borderHover
              )}
            >
              <div className="flex items-start justify-between gap-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <div className={cn("flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl", kpi.accent)}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className="text-[11px] sm:text-xs font-medium text-[var(--text-secondary)] leading-tight line-clamp-2">
                    {kpi.title}
                  </p>
                </div>
                <Badge tone={kpi.badgeTone} className="hidden sm:inline-flex num-tabular shrink-0">
                  {kpi.badge}
                </Badge>
              </div>
              <div className="mt-3 sm:mt-4">
                <p className="text-[17px] sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] num-tabular leading-tight">
                  {kpi.value}
                </p>
                <div className="mt-1 flex items-center justify-between gap-1">
                  <p className="text-[10px] sm:text-xs text-[var(--text-muted)] num-tabular line-clamp-1 sm:truncate">
                    {kpi.sub}
                  </p>
                  <Badge tone={kpi.badgeTone} className="sm:hidden num-tabular shrink-0 px-1.5 py-0 text-[10px]">
                    {kpi.badge}
                  </Badge>
                </div>
              </div>
            </motion.div>
          );

          if (kpi.href) {
            return (
              <Link key={kpi.title} href={kpi.href} onClick={kpi.onClick} className="block h-full">
                {cardInner}
              </Link>
            );
          }
          return <div key={kpi.title} className="h-full">{cardInner}</div>;
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Stacked Bar Chart: FY Arrears vs Collected */}
        <div className="surface-card p-4 sm:p-5 lg:col-span-7 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-3 sm:mb-4">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                {t.charts.fyTitle}
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {t.charts.fySubtitle}
              </p>
            </div>
            <Badge tone="neutral" className="num-tabular shrink-0">
              ₹500 / mo
            </Badge>
          </div>
          <div className="h-[240px] sm:h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fyChartData} margin={{ top: 8, right: 6, left: -4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                <XAxis
                  dataKey="period"
                  tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                  tick={{ fill: "var(--text-muted)", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <Tooltip
                  formatter={(value: number, name: string) => [
                    formatINR(value),
                    name === "collected" ? t.charts.collected : t.charts.arrears,
                  ]}
                  contentStyle={{
                    backgroundColor: "var(--bg-card)",
                    borderColor: "var(--border-subtle)",
                    borderRadius: "10px",
                    fontSize: "12px",
                    color: "var(--text-primary)",
                  }}
                />
                <Legend
                  formatter={(v) => (v === "collected" ? t.charts.collected : t.charts.arrears)}
                  wrapperStyle={{ fontSize: "12px" }}
                />
                <Bar
                  dataKey="collected"
                  stackId="a"
                  fill="#059669"
                  radius={[0, 0, 4, 4]}
                  maxBarSize={48}
                />
                <Bar
                  dataKey="arrears"
                  stackId="a"
                  fill="#DC2626"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={48}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Donut Chart: Flats vs Shops Pending Share */}
        <div className="surface-card p-4 sm:p-5 lg:col-span-5 flex flex-col">
          <div className="mb-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              {t.charts.shareTitle}
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 num-tabular">
              {lang === "mr" ? "फ्लॅट्स" : "Flats"}: {formatINR(flats.net_balance)} vs{" "}
              {lang === "mr" ? "दुकाने" : "Shops"}: {formatINR(shopsNet)}
            </p>
          </div>
          <div className="h-[200px] sm:h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={shareData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={80}
                  paddingAngle={2}
                >
                  {shareData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => formatINR(value)}
                  contentStyle={{
                    backgroundColor: "var(--bg-card)",
                    borderColor: "var(--border-subtle)",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-2 border-t border-[var(--border-subtle)] pt-3">
            {shareData.map((s) => (
              <div key={s.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="text-[var(--text-secondary)]">{s.name}</span>
                </div>
                <div className="flex items-center gap-2 num-tabular">
                  <span className="font-semibold text-[var(--text-primary)]">
                    {formatINR(s.value)}
                  </span>
                  <span className="text-[var(--text-muted)] w-11 text-right">
                    {percent(s.value, gt.net_balance)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Top Multi-Unit Defaulters + Secretary Action Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Top Defaulters */}
        <div className="surface-card p-4 sm:p-5 lg:col-span-7">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              {t.charts.topDefaulters}
            </h2>
            <Link
              href="/owners"
              className="text-xs font-medium text-[var(--brand-primary)] hover:underline inline-flex items-center gap-1"
            >
              {t.charts.viewAll}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {topDefaulters.map((o, idx) => (
              <div
                key={o.primary_owner_norm}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[var(--bg-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] num-tabular">
                      {idx + 1}
                    </span>
                    <Link
                      href={`/owners?q=${encodeURIComponent(o.owner_display_mr)}`}
                      className="truncate text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--brand-primary)]"
                    >
                      {o.owner_display_mr}
                    </Link>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 pl-7">
                    <Badge tone="neutral">
                      {o.unit_count} units ({o.flat_count}F / {o.shop_count}S)
                    </Badge>
                    {o.zero_paid_unit_count > 0 && (
                      <Badge tone="overdue">
                        {o.zero_paid_unit_count} zero-paid
                      </Badge>
                    )}
                    <span className="text-[11px] text-[var(--text-muted)] truncate max-w-[260px]">
                      {o.unit_labels_mr.join(", ")}
                    </span>
                  </div>
                </div>
                <div className="pl-7 sm:pl-0 text-left sm:text-right shrink-0">
                  <p className="text-sm font-bold text-[var(--status-overdue)] num-tabular">
                    {formatINR(o.net_balance)}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] num-tabular">
                    {percent(o.net_balance, gt.net_balance)}% {lang === "mr" ? "हिस्सा" : "of total"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Secretary Action Queue */}
        <div className="surface-card p-4 sm:p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              {t.charts.actionQueue}
            </h2>
            <Badge tone={openActionFlags.length > 0 ? "partial" : "clear"} className="num-tabular">
              {openActionFlags.length} {lang === "mr" ? "प्रलंबित" : "open"}
            </Badge>
          </div>
          <div className="space-y-2.5">
            {actionFlags.slice(0, 6).map((f) => (
              <div
                key={f.id}
                className={cn(
                  "rounded-xl border p-3 transition-opacity",
                  f.is_resolved
                    ? "border-[var(--border-subtle)] bg-[var(--bg-canvas)] opacity-65"
                    : f.severity === "HIGH"
                    ? "border-[var(--status-overdue-border)] bg-[var(--status-overdue-bg)]/60"
                    : "border-[var(--status-partial-border)] bg-[var(--status-partial-bg)]/60"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    onClick={() => openUnitDrawer(f.unit_code_norm)}
                    className="flex items-start gap-2 text-left cursor-pointer min-w-0"
                  >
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
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-xs text-[var(--text-primary)] num-tabular">
                          {f.unit_label_mr}
                        </span>
                        <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                          {lang === "mr" ? f.title_mr : f.title_en}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[var(--text-muted)] line-clamp-2">
                        {f.note_text}
                      </p>
                    </div>
                  </button>
                  <button
                    onClick={() => toggleFlagResolved(f.id)}
                    className="no-print shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 sm:py-1 text-[11px] sm:text-[10px] font-medium hover:bg-[var(--bg-subtle)] cursor-pointer active:scale-95 transition-transform"
                  >
                    {f.is_resolved ? t.actions.reopen : t.actions.resolve}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
