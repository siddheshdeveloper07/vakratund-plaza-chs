"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { Building2, FileSpreadsheet, Search, Store, Users, Wallet, X } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { matchesUnitSearch } from "@/lib/normalize";
import { formatINR } from "@/lib/format";
import { StatusBadge } from "@/components/ui/primitives";

export function CommandPalette() {
  const { commandOpen, setCommandOpen, dataset, openUnitDrawer, lang, t } = useAppState();
  const [query, setQuery] = useState("");
  const router = useRouter();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen(!commandOpen);
      } else if (e.key === "Escape" && commandOpen) {
        setCommandOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [commandOpen, setCommandOpen]);

  useEffect(() => {
    if (!commandOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [commandOpen]);

  const matchingUnits = useMemo(() => {
    if (!query.trim()) return dataset.units.slice(0, 12);
    return dataset.units.filter((u) => matchesUnitSearch(query, u)).slice(0, 18);
  }, [dataset.units, query]);

  const matchingOwners = useMemo(() => {
    if (!query.trim()) return dataset.owners.slice(0, 5);
    const q = query.trim().normalize("NFC").toLowerCase();
    return dataset.owners
      .filter((o) => o.owner_display_mr.normalize("NFC").toLowerCase().includes(q))
      .slice(0, 6);
  }, [dataset.owners, query]);

  if (!commandOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center bg-slate-950/45 pt-3 sm:pt-[12vh] px-2.5 sm:px-4 backdrop-blur-[2px] pt-safe"
      onClick={() => setCommandOpen(false)}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-[var(--shadow-elevated)]"
        onClick={(e) => e.stopPropagation()}
      >
        <Command shouldFilter={false} className="flex flex-col">
          <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] px-3.5 sm:px-4 py-2.5 sm:py-3">
            <Search className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
            <Command.Input
              autoFocus
              value={query}
              onValueChange={setQuery}
              placeholder={
                lang === "mr"
                  ? "फ्लॅट, दुकान किंवा मालक शोधा... (201, दु/२७, राणे)"
                  : "Search flat, shop or owner... (201, दु/२७, Rane)"
              }
              className="w-full bg-transparent text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
            />
            <button
              onClick={() => setCommandOpen(false)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              aria-label="Close search"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <Command.List className="max-h-[calc(100dvh-9rem)] sm:max-h-[420px] overflow-y-auto overscroll-contain p-2 ledger-scroll">
            {matchingUnits.length === 0 && matchingOwners.length === 0 && (
              <div className="py-10 text-center text-sm text-[var(--text-muted)]">
                {lang === "mr" ? "कोणतेही जुळणारे युनिट सापडले नाही" : "No matching units or owners found"}
              </div>
            )}

            {matchingUnits.length > 0 && (
              <Command.Group
                heading={
                  <span className="px-2 py-1 text-[11px] font-medium text-[var(--text-muted)]">
                    {lang === "mr" ? "फ्लॅट्स व दुकाने" : "Units"} ({matchingUnits.length})
                  </span>
                }
              >
                {matchingUnits.map((u) => (
                  <Command.Item
                    key={u.unit_code_norm}
                    value={u.unit_code_norm}
                    onSelect={() => {
                      openUnitDrawer(u.unit_code_norm);
                      setCommandOpen(false);
                      setQuery("");
                    }}
                    className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm cursor-pointer aria-selected:bg-[var(--brand-accent-soft)] hover:bg-[var(--bg-subtle)]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--brand-primary)]">
                        {u.unit_type === "FLAT" ? (
                          <Building2 className="h-4 w-4" />
                        ) : (
                          <Store className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[var(--text-primary)] num-tabular">
                            {u.unit_label_mr}
                          </span>
                          <span className="text-[10px] font-mono text-[var(--text-muted)] bg-[var(--bg-subtle)] px-1.5 py-0.5 rounded">
                            {u.unit_code_norm}
                          </span>
                        </div>
                        <p className="truncate text-xs text-[var(--text-secondary)]">
                          {u.primary_owner_display_mr}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end sm:flex-row sm:items-center gap-1 sm:gap-2.5 shrink-0">
                      <span
                        className={`font-semibold text-sm num-tabular sm:w-24 text-right sm:order-2 ${
                          u.net_balance < 0
                            ? "text-[var(--status-advance)]"
                            : u.net_balance === 0
                            ? "text-[var(--status-clear)]"
                            : u.zero_paid_fy22_26
                            ? "text-[var(--status-overdue)]"
                            : "text-[var(--text-primary)]"
                        }`}
                      >
                        {formatINR(u.net_balance)}
                      </span>
                      <div className="sm:order-1">
                        <StatusBadge status={u.status} label={t.status[u.status]} />
                      </div>
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {matchingOwners.length > 0 && (
              <Command.Group
                heading={
                  <span className="mt-2 block px-2 py-1 text-[11px] font-medium text-[var(--text-muted)]">
                    {lang === "mr" ? "मालकनिहाय एकत्रित" : "Owners"}
                  </span>
                }
              >
                {matchingOwners.map((o) => (
                  <Command.Item
                    key={o.primary_owner_norm}
                    value={o.primary_owner_norm}
                    onSelect={() => {
                      router.push(`/owners?q=${encodeURIComponent(o.owner_display_mr)}`);
                      setCommandOpen(false);
                      setQuery("");
                    }}
                    className="flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm cursor-pointer aria-selected:bg-[var(--brand-accent-soft)] hover:bg-[var(--bg-subtle)]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Users className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[var(--text-primary)]">
                          {o.owner_display_mr}
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {o.unit_count} units ({o.flat_count}F / {o.shop_count}S)
                        </p>
                      </div>
                    </div>
                    <span className="font-semibold text-sm num-tabular text-[var(--status-overdue)] shrink-0">
                      {formatINR(o.net_balance)}
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            <Command.Group
              heading={
                <span className="mt-2 block px-2 py-1 text-[11px] font-medium text-[var(--text-muted)]">
                  {lang === "mr" ? "त्वरित नेव्हिगेशन" : "Quick Actions"}
                </span>
              }
            >
              <Command.Item
                value="nav-ledger"
                onSelect={() => {
                  router.push("/ledger");
                  setCommandOpen(false);
                }}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm cursor-pointer hover:bg-[var(--bg-subtle)]"
              >
                <FileSpreadsheet className="h-4 w-4 text-[var(--brand-primary)]" />
                <span>{t.nav.ledger}</span>
              </Command.Item>
              <Command.Item
                value="nav-collections"
                onSelect={() => {
                  router.push("/collections");
                  setCommandOpen(false);
                }}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm cursor-pointer hover:bg-[var(--bg-subtle)]"
              >
                <Wallet className="h-4 w-4 text-[var(--brand-primary)]" />
                <span>{t.nav.collections}</span>
              </Command.Item>
            </Command.Group>
          </Command.List>

          <div className="hidden sm:flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 px-4 py-2 text-[11px] text-[var(--text-muted)]">
            <span>
              {lang === "mr"
                ? "देवनागरी व इंग्रजी दोन्ही अंक समर्थित (उदा. 201 / २०१ / du/27 / दु/२७)"
                : "Supports Marathi & English lookup (e.g. 201 / २०१ / du/27 / दु/२७ / 105f)"}
            </span>
            <kbd className="rounded border border-[var(--border-strong)] bg-[var(--bg-card)] px-1.5 py-0.5 font-mono text-[10px]">
              ESC
            </kbd>
          </div>
        </Command>
      </div>
    </div>
  );
}
