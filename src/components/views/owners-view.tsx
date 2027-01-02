"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Search,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useAppState } from "@/components/providers/app-state-provider";
import {
  buildOwnerConsolidatedWhatsAppMr,
  buildWhatsAppUrl,
  formatINR,
  formatOwnerAddress,
  hasOwnerContact,
  percent,
} from "@/lib/format";
import { Badge, Button, Input, StatusBadge } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export function OwnersView() {
  const { dataset, lang, t, openUnitDrawer, openOwnerContactModal } = useAppState();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState("");
  const [onlyMulti, setOnlyMulti] = useState(false);
  const [onlyMissingContact, setOnlyMissingContact] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [copiedOwner, setCopiedOwner] = useState<string | null>(null);

  useEffect(() => {
    const q = searchParams.get("q");
    if (q) {
      setQuery(q);
      const match = dataset.owners.find(
        (o) => o.owner_display_mr.normalize("NFC").toLowerCase().includes(q.normalize("NFC").toLowerCase())
      );
      if (match) {
        setExpanded(new Set([match.primary_owner_norm]));
      }
    }
  }, [searchParams, dataset.owners]);

  const missingContactCount = useMemo(
    () => dataset.owners.filter((o) => !hasOwnerContact(o.contact)).length,
    [dataset.owners]
  );

  const filteredOwners = useMemo(() => {
    let rows = dataset.owners;
    if (onlyMulti) rows = rows.filter((o) => o.unit_count > 1);
    if (onlyMissingContact) rows = rows.filter((o) => !hasOwnerContact(o.contact));
    if (query.trim()) {
      const q = query.trim().normalize("NFC").toLowerCase();
      rows = rows.filter((o) => {
        const addr = formatOwnerAddress(o.contact).toLowerCase();
        return (
          o.owner_display_mr.normalize("NFC").toLowerCase().includes(q) ||
          o.unit_labels_mr.some((lbl) => lbl.toLowerCase().includes(q)) ||
          o.unit_codes_norm.some((code) => code.toLowerCase().includes(q)) ||
          (o.contact?.phone || "").toLowerCase().includes(q) ||
          (o.contact?.whatsapp_number || "").toLowerCase().includes(q) ||
          (o.contact?.email || "").toLowerCase().includes(q) ||
          addr.includes(q)
        );
      });
    }
    return rows;
  }, [dataset.owners, query, onlyMulti, onlyMissingContact]);

  const toggle = (key: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleCopyOwner = async (owner: (typeof dataset.owners)[number]) => {
    const msg = buildOwnerConsolidatedWhatsAppMr({
      owner_display_mr: owner.owner_display_mr,
      units: owner.units.map((u) => ({
        unit_label_mr: u.unit_label_mr,
        net_balance: u.net_balance,
      })),
      net_balance: owner.net_balance,
    });
    try {
      await navigator.clipboard.writeText(msg);
      setCopiedOwner(owner.primary_owner_norm);
      toast.success(
        lang === "mr" ? "एकत्रित WhatsApp संदेश कॉपी झाला!" : "Consolidated WhatsApp reminder copied!"
      );
      setTimeout(() => setCopiedOwner(null), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const grandNet = dataset.sectionTotals.GRAND_TOTAL.net_balance;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
            {t.nav.owners}
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5 num-tabular">
            {dataset.distinctOwnerCount}{" "}
            {lang === "mr"
              ? "भिन्न मालक — फ्लॅट्स + दुकाने एकत्रित थकबाकी"
              : "distinct owner records — consolidated Flat + Shop exposure"}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            onClick={() => setOnlyMulti((v) => !v)}
            className={cn(
              "shrink-0 rounded-lg px-3 py-2 sm:py-1.5 text-xs font-medium border cursor-pointer whitespace-nowrap",
              onlyMulti
                ? "bg-[var(--brand-primary)] text-white border-transparent"
                : "bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-subtle)]"
            )}
          >
            <Users className="inline h-3.5 w-3.5 mr-1" />
            {lang === "mr" ? "फक्त बहु-युनिट मालक" : "Multi-Unit Only"}
          </button>
          <button
            onClick={() => setOnlyMissingContact((v) => !v)}
            className={cn(
              "shrink-0 rounded-lg px-3 py-2 sm:py-1.5 text-xs font-medium border cursor-pointer whitespace-nowrap num-tabular",
              onlyMissingContact
                ? "bg-[var(--brand-primary)] text-white border-transparent"
                : "bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-subtle)]"
            )}
          >
            <MapPin className="inline h-3.5 w-3.5 mr-1" />
            {lang === "mr"
              ? `संपर्क बाकी (${missingContactCount})`
              : `Missing Contact (${missingContactCount})`}
          </button>
          <div className="relative flex-1 min-w-[180px] sm:w-64 sm:flex-none">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                lang === "mr"
                  ? "नाव, फोन किंवा पत्ता शोधा..."
                  : "Search name, phone, address..."
              }
              className="pl-8 h-9 sm:h-8 text-sm sm:text-xs"
            />
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        {filteredOwners.map((owner) => {
          const isOpen = expanded.has(owner.primary_owner_norm);
          const contact = owner.contact || null;
          const addressText = formatOwnerAddress(contact);
          const contactSaved = hasOwnerContact(contact);
          const primaryLink =
            owner.units[0]?.owners.find((o) => o.role === "PRIMARY") ||
            owner.units[0]?.owners[0] ||
            null;
          const targetOwnerId = owner.owner_id ?? primaryLink?.owner_id ?? null;
          const targetOwnerNorm = primaryLink?.name_norm || owner.primary_owner_norm;
          const targetOwnerName = primaryLink?.name_mr || owner.owner_display_mr;
          const waPhone = contact?.whatsapp_number || contact?.phone;
          const waMsg = buildOwnerConsolidatedWhatsAppMr({
            owner_display_mr: owner.owner_display_mr,
            units: owner.units.map((u) => ({
              unit_label_mr: u.unit_label_mr,
              net_balance: u.net_balance,
            })),
            net_balance: owner.net_balance,
          });
          const waUrl = buildWhatsAppUrl(waPhone, waMsg);

          return (
            <div key={owner.primary_owner_norm} className="surface-card overflow-hidden">
              <div
                onClick={() => toggle(owner.primary_owner_norm)}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 cursor-pointer hover:bg-[var(--bg-subtle)]/40 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="mt-0.5 text-[var(--text-muted)] shrink-0">
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-[var(--text-primary)]">
                        {owner.owner_display_mr}
                      </p>
                      <Badge tone={owner.unit_count > 1 ? "brand" : "neutral"}>
                        {owner.unit_count} {lang === "mr" ? "युनिट्स" : "units"} ({owner.flat_count}F / {owner.shop_count}S)
                      </Badge>
                      {owner.zero_paid_unit_count > 0 && (
                        <Badge tone="overdue">
                          {owner.zero_paid_unit_count} {lang === "mr" ? "शून्य जमा" : "zero-paid"}
                        </Badge>
                      )}
                      {!contactSaved && (
                        <Badge tone="partial">
                          {lang === "mr" ? "पत्ता/फोन बाकी" : "No contact"}
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-muted)] truncate">
                      {owner.unit_labels_mr.join(", ")}
                    </p>
                    {contactSaved && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-secondary)]">
                        {contact?.phone && (
                          <span className="inline-flex items-center gap-1 num-tabular">
                            <Phone className="h-3 w-3 text-[var(--brand-primary)]" />
                            {contact.phone}
                          </span>
                        )}
                        {contact?.email && (
                          <span className="inline-flex items-center gap-1 truncate max-w-[220px]">
                            <Mail className="h-3 w-3 text-[var(--text-muted)]" />
                            {contact.email}
                          </span>
                        )}
                        {addressText && (
                          <span className="inline-flex items-center gap-1 truncate max-w-[320px]">
                            <MapPin className="h-3 w-3 text-[var(--text-muted)] shrink-0" />
                            {addressText}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 pl-7 sm:pl-0 shrink-0">
                  <div className="text-left sm:text-right num-tabular">
                    <p
                      className={cn(
                        "text-base font-bold",
                        owner.net_balance < 0
                          ? "text-[var(--status-advance)]"
                          : owner.net_balance === 0
                          ? "text-[var(--status-clear)]"
                          : "text-[var(--status-overdue)]"
                      )}
                    >
                      {formatINR(owner.net_balance)}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {percent(owner.net_balance, grandNet)}% {lang === "mr" ? "एकूण थकबाकीपैकी" : "of total due"}
                    </p>
                  </div>
                  <div className="no-print flex items-center gap-1.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      title={lang === "mr" ? "संपर्क व पत्ता संपादित करा" : "Edit contact & address"}
                      onClick={(e) => {
                        e.stopPropagation();
                        openOwnerContactModal({
                          owner_id: targetOwnerId,
                          full_name_norm: targetOwnerNorm,
                          full_name_mr: targetOwnerName,
                          unit_code_norm: owner.unit_codes_norm[0] || null,
                          unit_labels_mr: owner.unit_labels_mr,
                          existingContact: contact,
                        });
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span className="hidden lg:inline">
                        {contactSaved
                          ? lang === "mr"
                            ? "संपर्क"
                            : "Edit"
                          : lang === "mr"
                          ? "पत्ता जोडा"
                          : "Add Contact"}
                      </span>
                    </Button>
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--status-clear-border)] bg-[var(--status-clear-bg)] text-[var(--status-clear)] hover:opacity-90"
                        title={lang === "mr" ? "WhatsApp वर पाठवा" : "Send on WhatsApp"}
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopyOwner(owner);
                      }}
                    >
                      {copiedOwner === owner.primary_owner_norm ? (
                        <Check className="h-3.5 w-3.5 text-[var(--status-clear)]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span className="hidden md:inline">WhatsApp</span>
                    </Button>
                  </div>
                </div>
              </div>

              {isOpen && (
                <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-2.5 sm:p-3 space-y-3">
                  {/* Expanded contact & address strip */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 text-xs">
                    {contactSaved ? (
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                          {contact?.phone && (
                            <a
                              href={`tel:${contact.phone}`}
                              className="inline-flex items-center gap-1.5 font-semibold text-[var(--brand-primary)] hover:underline num-tabular"
                            >
                              <Phone className="h-3.5 w-3.5" />
                              {contact.phone}
                            </a>
                          )}
                          {contact?.alternate_phone && (
                            <a
                              href={`tel:${contact.alternate_phone}`}
                              className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:underline num-tabular"
                            >
                              Alt: {contact.alternate_phone}
                            </a>
                          )}
                          {contact?.whatsapp_number && contact.whatsapp_number !== contact.phone && (
                            <span className="inline-flex items-center gap-1 text-[var(--status-clear)] num-tabular">
                              <MessageCircle className="h-3 w-3" />
                              {contact.whatsapp_number}
                            </span>
                          )}
                          {contact?.email && (
                            <a
                              href={`mailto:${contact.email}`}
                              className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:underline"
                            >
                              <Mail className="h-3.5 w-3.5" />
                              {contact.email}
                            </a>
                          )}
                          {contact?.is_resident && (
                            <Badge tone="brand" className="text-[10px]">
                              {lang === "mr" ? "रहिवासी" : "Resident"}
                            </Badge>
                          )}
                        </div>
                        {addressText && (
                          <p className="flex items-start gap-1.5 text-[var(--text-secondary)]">
                            <MapPin className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0 mt-0.5" />
                            <span>{addressText}</span>
                          </p>
                        )}
                        {contact?.notes && (
                          <p className="text-[11px] text-[var(--text-muted)]">{contact.notes}</p>
                        )}
                      </div>
                    ) : (
                      <p className="text-[var(--text-muted)]">
                        {lang === "mr"
                          ? "या मालकाचा मोबाईल नंबर किंवा पत्रव्यवहाराचा पत्ता अद्याप नोंदवलेला नाही."
                          : "No phone number or correspondence address saved for this owner yet."}
                      </p>
                    )}
                    <Button
                      variant="soft"
                      size="sm"
                      className="no-print shrink-0 self-start sm:self-center"
                      onClick={() =>
                        openOwnerContactModal({
                          owner_id: targetOwnerId,
                          full_name_norm: targetOwnerNorm,
                          full_name_mr: targetOwnerName,
                          unit_code_norm: owner.unit_codes_norm[0] || null,
                          unit_labels_mr: owner.unit_labels_mr,
                          existingContact: contact,
                        })
                      }
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      {contactSaved
                        ? lang === "mr"
                          ? "माहिती बदला"
                          : "Edit Details"
                        : lang === "mr"
                        ? "संपर्क व पत्ता जोडा"
                        : "Add Contact & Address"}
                    </Button>
                  </div>
                  {/* Mobile stacked unit cards */}
                  <div className="sm:hidden space-y-2">
                    {owner.units.map((u) => (
                      <button
                        key={u.unit_code_norm}
                        type="button"
                        onClick={() => openUnitDrawer(u.unit_code_norm)}
                        className="w-full text-left rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 active:scale-[0.99] cursor-pointer space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-bold text-sm text-[var(--text-primary)] num-tabular">
                              {u.unit_label_mr}
                            </span>
                            <StatusBadge status={u.status} label={t.status[u.status]} />
                          </div>
                          <span
                            className={cn(
                              "font-bold text-sm num-tabular shrink-0",
                              u.net_balance < 0
                                ? "text-[var(--status-advance)]"
                                : u.net_balance === 0
                                ? "text-[var(--status-clear)]"
                                : "text-[var(--status-overdue)]"
                            )}
                          >
                            {formatINR(u.net_balance)}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-[11px] num-tabular text-[var(--text-muted)]">
                          <div>
                            <span>{lang === "mr" ? "थकबाकी" : "Arrears"}: </span>
                            <span className="font-medium text-[var(--text-primary)]">{formatINR(u.arrears_fy22_26)}</span>
                          </div>
                          <div>
                            <span>H1: </span>
                            <span className="font-medium text-[var(--text-primary)]">{formatINR(u.demand_h1_26_27)}</span>
                          </div>
                          <div className="text-right">
                            <span>{lang === "mr" ? "जमा" : "Paid"}: </span>
                            <span className="font-medium text-[var(--status-clear)]">
                              {u.current_year_paid > 0 ? formatINR(u.current_year_paid) : "—"}
                            </span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Desktop table */}
                  <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="text-[var(--text-muted)] border-b border-[var(--border-subtle)]">
                        <th className="py-1.5 px-2 text-left font-medium">{t.table.unit}</th>
                        <th className="py-1.5 px-2 text-right font-medium">{t.table.arrearsTotal}</th>
                        <th className="py-1.5 px-2 text-right font-medium">{t.table.h1Current}</th>
                        <th className="py-1.5 px-2 text-right font-medium">{t.table.currPaid}</th>
                        <th className="py-1.5 px-2 text-right font-medium">{t.table.netBalance}</th>
                        <th className="py-1.5 px-2 text-left font-medium">{t.table.status}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {owner.units.map((u) => (
                        <tr
                          key={u.unit_code_norm}
                          onClick={() => openUnitDrawer(u.unit_code_norm)}
                          className="cursor-pointer hover:bg-[var(--brand-accent-soft)]/50"
                        >
                          <td className="py-2 px-2 font-semibold text-[var(--text-primary)] num-tabular">
                            {u.unit_label_mr}
                            <span className="ml-1.5 text-[10px] font-mono text-[var(--text-muted)]">
                              ({u.unit_code_norm})
                            </span>
                          </td>
                          <td className="py-2 px-2 text-right num-tabular">{formatINR(u.arrears_fy22_26)}</td>
                          <td className="py-2 px-2 text-right num-tabular">{formatINR(u.demand_h1_26_27)}</td>
                          <td className="py-2 px-2 text-right num-tabular text-[var(--status-clear)]">
                            {u.current_year_paid > 0 ? formatINR(u.current_year_paid) : "—"}
                          </td>
                          <td className="py-2 px-2 text-right font-bold num-tabular text-[var(--status-overdue)]">
                            {formatINR(u.net_balance)}
                          </td>
                          <td className="py-2 px-2">
                            <StatusBadge status={u.status} label={t.status[u.status]} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
