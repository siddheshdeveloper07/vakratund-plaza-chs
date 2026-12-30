"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Boxes, Minus, Plus, Wrench } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { formatDate, formatINR } from "@/lib/format";
import { Badge, Button, Input, Label, Select } from "@/components/ui/primitives";
import type { InventoryItemRecord } from "@/lib/types";

function estimateDepreciatedValue(item: InventoryItemRecord): number {
  const purchaseYear = new Date(item.purchase_date).getFullYear();
  const age = Math.max(0, 2026 - purchaseYear);
  const annual = item.useful_life_years > 0 ? item.purchase_cost / item.useful_life_years : 0;
  return Math.max(Math.round(item.purchase_cost * 0.1), Math.round(item.purchase_cost - age * annual));
}

export function InventoryView() {
  const { inventory, addInventoryItem, adjustInventoryQty, lang, t } = useAppState();
  const [showAdd, setShowAdd] = useState(false);
  const [nameMr, setNameMr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [category, setCategory] = useState("Water & Plumbing");
  const [location, setLocation] = useState("");
  const [qty, setQty] = useState("1");
  const [cost, setCost] = useState("0");
  const [amcVendor, setAmcVendor] = useState("");

  const totals = useMemo(() => {
    const gross = inventory.reduce((s, i) => s + i.purchase_cost, 0);
    const dep = inventory.reduce((s, i) => s + estimateDepreciatedValue(i), 0);
    const repairCount = inventory.filter((i) => i.condition === "REPAIR_NEEDED").length;
    const amcSoon = inventory.filter(
      (i) => i.amc_renewal_date && i.amc_renewal_date <= "2027-02-01"
    ).length;
    return { gross, dep, repairCount, amcSoon };
  }, [inventory]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim() && !nameMr.trim()) return;
    addInventoryItem({
      asset_code: `AST-${Date.now().toString().slice(-4)}`,
      name_mr: nameMr.trim() || nameEn.trim(),
      name_en: nameEn.trim() || nameMr.trim(),
      category,
      location: location.trim() || "Society Premises",
      quantity: Math.max(1, Number(qty) || 1),
      unit_measure: "Nos",
      condition: "GOOD",
      purchase_date: "2026-12-29",
      purchase_cost: Math.max(0, Number(cost) || 0),
      useful_life_years: 8,
      amc_vendor: amcVendor.trim() || "In-house",
      amc_renewal_date: null,
      notes: "Added via Secretary Command Center.",
    });
    setShowAdd(false);
    setNameMr("");
    setNameEn("");
    setLocation("");
    setCost("0");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{t.nav.inventory}</h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            {lang === "mr"
              ? "AppSociety सुसंगत मालमत्ता रजिस्टर, घसारा अंदाज आणि AMC नूतनीकरण सूचना"
              : "AppSociety-parity society asset register, depreciation estimate & AMC renewal tracking"}
          </p>
        </div>
        <Button variant="primary" size="md" className="h-10 sm:h-9 w-full sm:w-auto justify-center" onClick={() => setShowAdd((v) => !v)}>
          <Plus className="h-4 w-4" />
          {lang === "mr" ? "नवीन मालमत्ता जोडा" : "Add Asset"}
        </Button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="surface-card p-3 sm:p-4">
          <p className="text-[11px] sm:text-xs text-[var(--text-muted)]">{lang === "mr" ? "एकूण मालमत्ता" : "Total Assets"}</p>
          <p className="mt-1 text-lg sm:text-xl font-bold num-tabular">{inventory.length}</p>
        </div>
        <div className="surface-card p-3 sm:p-4">
          <p className="text-[11px] sm:text-xs text-[var(--text-muted)]">{lang === "mr" ? "खरेदी मूल्य" : "Original Cost"}</p>
          <p className="mt-1 text-lg sm:text-xl font-bold num-tabular">{formatINR(totals.gross)}</p>
        </div>
        <div className="surface-card p-3 sm:p-4">
          <p className="text-[11px] sm:text-xs text-[var(--text-muted)]">{lang === "mr" ? "अंदाजित वर्तमान मूल्य" : "Depreciated Value"}</p>
          <p className="mt-1 text-lg sm:text-xl font-bold num-tabular text-[var(--brand-primary)]">{formatINR(totals.dep)}</p>
        </div>
        <div className="surface-card p-3 sm:p-4">
          <p className="text-[11px] sm:text-xs text-[var(--text-muted)]">{lang === "mr" ? "AMC / दुरुस्ती इशारे" : "AMC / Repair Alerts"}</p>
          <p className="mt-1 text-lg sm:text-xl font-bold num-tabular text-[var(--status-partial)]">
            {totals.amcSoon + totals.repairCount}
          </p>
        </div>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="surface-card p-4 space-y-3">
          <h3 className="text-sm font-semibold">{lang === "mr" ? "नवीन साहित्य / मालमत्ता नोंद" : "New Asset Entry"}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label>Name (Marathi)</Label>
              <Input value={nameMr} onChange={(e) => setNameMr(e.target.value)} placeholder="उदा. नवीन पंप" />
            </div>
            <div className="space-y-1">
              <Label>Name (English)</Label>
              <Input value={nameEn} onChange={(e) => setNameEn(e.target.value)} placeholder="e.g. Water Tank Float Valve" required />
            </div>
            <div className="space-y-1">
              <Label>Category</Label>
              <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option>Water & Plumbing</option>
                <option>Security & Surveillance</option>
                <option>Fire Safety</option>
                <option>Electrical</option>
                <option>Office Assets</option>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Location</Label>
              <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Pump Room / Gate" />
            </div>
            <div className="space-y-1">
              <Label>Quantity & Cost (₹)</Label>
              <div className="flex gap-2">
                <Input type="number" value={qty} onChange={(e) => setQty(e.target.value)} className="w-20 num-tabular" />
                <Input type="number" value={cost} onChange={(e) => setCost(e.target.value)} className="flex-1 num-tabular" />
              </div>
            </div>
            <div className="space-y-1">
              <Label>AMC Vendor</Label>
              <Input value={amcVendor} onChange={(e) => setAmcVendor(e.target.value)} placeholder="Vendor name" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button type="submit" variant="primary" size="sm">Save Asset</Button>
          </div>
        </form>
      )}

      {/* Mobile Asset Cards */}
      <div className="md:hidden space-y-2.5">
        {inventory.map((item) => {
          const amcDueSoon = item.amc_renewal_date && item.amc_renewal_date <= "2027-02-01";
          return (
            <div key={item.id} className="surface-card p-3.5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-accent-soft)] text-[var(--brand-primary)]">
                    <Boxes className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--text-primary)] leading-snug">
                      {lang === "mr" ? item.name_mr : item.name_en}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      <span className="font-mono">{item.asset_code}</span> · {item.category}
                    </p>
                  </div>
                </div>
                <Badge
                  tone={
                    item.condition === "EXCELLENT" || item.condition === "GOOD"
                      ? "clear"
                      : item.condition === "FAIR"
                      ? "partial"
                      : "overdue"
                  }
                  className="shrink-0"
                >
                  {item.condition === "REPAIR_NEEDED" && <Wrench className="h-3 w-3" />}
                  {item.condition}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-2.5 text-xs">
                <div>
                  <p className="text-[10px] text-[var(--text-muted)]">{lang === "mr" ? "खरेदी / वर्तमान मूल्य" : "Cost / Est. WDV"}</p>
                  <p className="font-semibold num-tabular">{formatINR(item.purchase_cost)}</p>
                  <p className="text-[10px] text-[var(--text-muted)] num-tabular">
                    WDV: {formatINR(estimateDepreciatedValue(item))}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-[var(--text-muted)]">{lang === "mr" ? "ठिकाण / AMC" : "Location / AMC"}</p>
                  <p className="font-medium truncate">{item.location}</p>
                  {item.amc_renewal_date ? (
                    <p className={amcDueSoon ? "text-[10px] font-semibold text-[var(--status-partial)]" : "text-[10px] text-[var(--text-muted)]"}>
                      AMC: {formatDate(item.amc_renewal_date, lang)}
                    </p>
                  ) : (
                    <p className="text-[10px] text-[var(--text-muted)]">{item.amc_vendor}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <span className="text-xs text-[var(--text-secondary)]">
                  {lang === "mr" ? "साठा प्रमाण" : "Stock Quantity"}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => adjustInventoryQty(item.id, -1, "Issued")}
                    className="h-9 w-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] inline-flex items-center justify-center hover:bg-[var(--bg-subtle)] active:scale-95 cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="font-bold text-sm num-tabular w-10 text-center">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => adjustInventoryQty(item.id, 1, "Restocked")}
                    className="h-9 w-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] inline-flex items-center justify-center hover:bg-[var(--bg-subtle)] active:scale-95 cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Asset Table */}
      <div className="hidden md:block surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-strong)] text-[var(--text-secondary)]">
                <th className="py-2.5 px-3 text-left font-semibold">Code</th>
                <th className="py-2.5 px-3 text-left font-semibold">Asset</th>
                <th className="py-2.5 px-3 text-left font-semibold">Location</th>
                <th className="py-2.5 px-3 text-center font-semibold">Qty / Stock</th>
                <th className="py-2.5 px-3 text-left font-semibold">Condition</th>
                <th className="py-2.5 px-3 text-right font-semibold">Cost / Est. Value</th>
                <th className="py-2.5 px-3 text-left font-semibold">AMC Renewal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {inventory.map((item) => {
                const amcDueSoon = item.amc_renewal_date && item.amc_renewal_date <= "2027-02-01";
                return (
                  <tr key={item.id} className="hover:bg-[var(--bg-subtle)]/40">
                    <td className="py-2.5 px-3 font-mono text-[var(--text-muted)]">{item.asset_code}</td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-start gap-2">
                        <Boxes className="h-4 w-4 text-[var(--brand-primary)] shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-[var(--text-primary)]">
                            {lang === "mr" ? item.name_mr : item.name_en}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)]">{item.category} · {item.amc_vendor}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-[var(--text-secondary)]">{item.location}</td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => adjustInventoryQty(item.id, -1, "Issued")}
                          className="h-6 w-6 rounded border border-[var(--border-subtle)] inline-flex items-center justify-center hover:bg-[var(--bg-subtle)] cursor-pointer"
                          title="Stock Out"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="font-bold num-tabular w-10 text-center">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => adjustInventoryQty(item.id, 1, "Restocked")}
                          className="h-6 w-6 rounded border border-[var(--border-subtle)] inline-flex items-center justify-center hover:bg-[var(--bg-subtle)] cursor-pointer"
                          title="Stock In"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <Badge
                        tone={
                          item.condition === "EXCELLENT" || item.condition === "GOOD"
                            ? "clear"
                            : item.condition === "FAIR"
                            ? "partial"
                            : "overdue"
                        }
                      >
                        {item.condition === "REPAIR_NEEDED" && <Wrench className="h-3 w-3" />}
                        {item.condition}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-3 text-right num-tabular">
                      <p className="font-semibold">{formatINR(item.purchase_cost)}</p>
                      <p className="text-[10px] text-[var(--text-muted)]">
                        WDV: {formatINR(estimateDepreciatedValue(item))}
                      </p>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {item.amc_renewal_date ? (
                        <div className="flex items-center gap-1">
                          {amcDueSoon && <AlertTriangle className="h-3.5 w-3.5 text-[var(--status-partial)]" />}
                          <span className={amcDueSoon ? "text-[var(--status-partial)] font-semibold" : "text-[var(--text-secondary)]"}>
                            {formatDate(item.amc_renewal_date, lang)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[var(--text-muted)]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
