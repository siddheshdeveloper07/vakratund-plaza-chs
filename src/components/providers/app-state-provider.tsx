"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { toast } from "sonner";
import type {
  AppLang,
  AuditLogRecord,
  InventoryItemRecord,
  MeetingRecord,
  NoticeRecord,
  OwnerContact,
  OwnerExposureRow,
  PassbookAdjustment,
  PaymentMode,
  PaymentRecord,
  SectionCode,
  SectionTotalRow,
  SocietyDataset,
  SocietyDocumentRecord,
  UnitFlagRecord,
  UnitMatrixRow,
} from "@/lib/types";
import {
  INITIAL_DOCUMENTS,
  INITIAL_INVENTORY_ITEMS,
  INITIAL_MEETINGS,
  INITIAL_NOTICES,
} from "@/lib/societal-defaults";
import { getDict } from "@/lib/i18n";

export type UnitTypeFilter = "ALL" | "FLAT" | "SHOP";
export type StatusFilter = "ALL" | "ZERO_PAID" | "PENDING" | "CLEAR" | "ADVANCE" | "NEEDS_CHECK";

interface NewPaymentInput {
  unit_code_norm: string;
  amount: number;
  payment_date: string;
  mode: PaymentMode;
  billing_period_code: string | null;
  receipt_no: string;
  bank_ref?: string;
  remarks?: string;
  is_advance?: boolean;
}

export interface OwnerContactModalTarget {
  owner_id: string | null;
  full_name_norm: string;
  full_name_mr: string;
  unit_code_norm?: string | null;
  unit_labels_mr?: string[];
  existingContact?: OwnerContact | null;
}

export interface SaveOwnerContactInput {
  owner_id: string | null;
  full_name_norm: string;
  full_name_mr: string;
  unit_code_norm?: string | null;
  phone: string | null;
  alternate_phone: string | null;
  whatsapp_number: string | null;
  email: string | null;
  whatsapp_opt_in: boolean;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  is_resident: boolean;
  notes: string | null;
}

interface AppStateContextValue {
  lang: AppLang;
  setLang: (lang: AppLang) => void;
  t: (typeof import("@/lib/i18n").DICTIONARY)[AppLang];
  dataset: SocietyDataset;
  unitTypeFilter: UnitTypeFilter;
  setUnitTypeFilter: (v: UnitTypeFilter) => void;
  statusFilter: StatusFilter;
  setStatusFilter: (v: StatusFilter) => void;
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  commandOpen: boolean;
  setCommandOpen: (v: boolean) => void;
  selectedUnitCode: string | null;
  openUnitDrawer: (unitCodeNorm: string) => void;
  closeUnitDrawer: () => void;
  paymentModalUnit: string | null;
  openPaymentModal: (unitCodeNorm?: string) => void;
  closePaymentModal: () => void;
  ownerContactTarget: OwnerContactModalTarget | null;
  openOwnerContactModal: (target: OwnerContactModalTarget) => void;
  closeOwnerContactModal: () => void;
  saveOwnerContact: (input: SaveOwnerContactInput) => Promise<OwnerContact | null>;
  recordPayment: (input: NewPaymentInput) => Promise<PaymentRecord | null>;
  toggleFlagResolved: (flagId: string) => void;
  addPassbookAdjustment: (adj: Omit<PassbookAdjustment, "id">) => void;
  // AppSociety Parity state
  inventory: InventoryItemRecord[];
  addInventoryItem: (item: Omit<InventoryItemRecord, "id">) => void;
  adjustInventoryQty: (id: string, delta: number, reason: string) => void;
  documents: SocietyDocumentRecord[];
  addDocument: (doc: Omit<SocietyDocumentRecord, "id">) => void;
  notices: NoticeRecord[];
  addNotice: (notice: Omit<NoticeRecord, "id">) => void;
  meetings: MeetingRecord[];
  addMeeting: (meeting: Omit<MeetingRecord, "id">) => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

function recomputeDataset(base: SocietyDataset, units: UnitMatrixRow[], payments: PaymentRecord[], flags: UnitFlagRecord[], auditLogs: AuditLogRecord[], passbookAdjustments: PassbookAdjustment[]): SocietyDataset {
  const ownerMap = new Map<string, OwnerExposureRow>();
  for (const row of units) {
    const primaryLink =
      row.owners.find((o) => o.role === "PRIMARY") || row.owners[0] || null;
    const existing = ownerMap.get(row.primary_owner_norm);
    if (!existing) {
      ownerMap.set(row.primary_owner_norm, {
        owner_id: primaryLink?.owner_id ?? null,
        primary_owner_norm: row.primary_owner_norm,
        owner_display_mr: row.primary_owner_display_mr,
        contact: primaryLink?.contact ?? null,
        unit_count: 1,
        flat_count: row.unit_type === "FLAT" ? 1 : 0,
        shop_count: row.unit_type === "SHOP" ? 1 : 0,
        zero_paid_unit_count: row.zero_paid_fy22_26 ? 1 : 0,
        unit_labels_mr: [row.unit_label_mr],
        unit_codes_norm: [row.unit_code_norm],
        units: [row],
        total_billed: row.gross_billed,
        total_paid: row.total_paid,
        total_arrears_fy22_26: row.arrears_fy22_26,
        total_current_year_paid: row.current_year_paid,
        net_balance: row.net_balance,
      });
    } else {
      if (!existing.owner_id && primaryLink?.owner_id) {
        existing.owner_id = primaryLink.owner_id;
      }
      if (!existing.contact && primaryLink?.contact) {
        existing.contact = primaryLink.contact;
      }
      existing.unit_count += 1;
      if (row.unit_type === "FLAT") existing.flat_count += 1;
      else existing.shop_count += 1;
      if (row.zero_paid_fy22_26) existing.zero_paid_unit_count += 1;
      existing.unit_labels_mr.push(row.unit_label_mr);
      existing.unit_codes_norm.push(row.unit_code_norm);
      existing.units.push(row);
      existing.total_billed += row.gross_billed;
      existing.total_paid += row.total_paid;
      existing.total_arrears_fy22_26 += row.arrears_fy22_26;
      existing.total_current_year_paid += row.current_year_paid;
      existing.net_balance += row.net_balance;
    }
  }
  const owners = Array.from(ownerMap.values()).sort(
    (a, b) => b.net_balance - a.net_balance || b.unit_count - a.unit_count
  );

  const computeSection = (key: SectionCode | "GRAND_TOTAL", rows: UnitMatrixRow[]): SectionTotalRow => ({
    section_key: key,
    unit_count: rows.length,
    billed_fy22_26: rows.reduce((s, r) => s + r.billed_fy22_26, 0),
    billed_h1_26_27: rows.reduce((s, r) => s + r.demand_h1_26_27, 0),
    gross_billed: rows.reduce((s, r) => s + r.gross_billed, 0),
    arrears_fy22_23: rows.reduce((s, r) => s + r.arrears_fy22_23, 0),
    arrears_fy23_24: rows.reduce((s, r) => s + r.arrears_fy23_24, 0),
    arrears_fy24_25: rows.reduce((s, r) => s + r.arrears_fy24_25, 0),
    arrears_fy25_26: rows.reduce((s, r) => s + r.arrears_fy25_26, 0),
    arrears_fy22_26: rows.reduce((s, r) => s + r.arrears_fy22_26, 0),
    paid_fy22_26: rows.reduce((s, r) => s + r.paid_fy22_26, 0),
    current_year_paid: rows.reduce((s, r) => s + r.current_year_paid, 0),
    total_paid: rows.reduce((s, r) => s + r.total_paid, 0),
    net_balance: rows.reduce((s, r) => s + r.net_balance, 0),
    pending_count: rows.filter((r) => r.net_balance > 0).length,
    clear_count: rows.filter((r) => r.net_balance === 0).length,
    advance_count: rows.filter((r) => r.net_balance < 0).length,
    zero_paid_count: rows.filter((r) => r.zero_paid_fy22_26).length,
  });

  const sectionTotals: Record<SectionCode | "GRAND_TOTAL", SectionTotalRow> = {
    FLAT_101_222: computeSection("FLAT_101_222", units.filter((r) => r.section_code === "FLAT_101_222")),
    SHOP_01_34: computeSection("SHOP_01_34", units.filter((r) => r.section_code === "SHOP_01_34")),
    SHOP_35_52: computeSection("SHOP_35_52", units.filter((r) => r.section_code === "SHOP_35_52")),
    GRAND_TOTAL: computeSection("GRAND_TOTAL", units),
  };

  const zpRows = units.filter((r) => r.zero_paid_fy22_26);
  const zpEver = units.filter((r) => r.zero_paid_ever);
  const zpOnlyCurr = units.filter((r) => r.zero_paid_fy22_26 && !r.zero_paid_ever);

  return {
    ...base,
    units,
    owners,
    sectionTotals,
    zeroPaidSummary: {
      zero_paid_fy22_26_units: zpRows.length,
      zero_paid_flats: zpRows.filter((r) => r.unit_type === "FLAT").length,
      zero_paid_shops: zpRows.filter((r) => r.unit_type === "SHOP").length,
      zero_paid_ever_units: zpEver.length,
      zero_paid_ever_exposure: zpEver.reduce((s, r) => s + r.net_balance, 0),
      zero_paid_fy22_26_paid_curr_units: zpOnlyCurr.length,
      zero_paid_fy22_26_paid_curr_exposure: zpOnlyCurr.reduce((s, r) => s + r.net_balance, 0),
      combined_zero_paid_exposure: zpRows.reduce((s, r) => s + r.net_balance, 0),
      total_net_outstanding: sectionTotals.GRAND_TOTAL.net_balance,
    },
    payments,
    flags,
    auditLogs,
    passbookAdjustments,
    distinctOwnerCount: owners.length,
  };
}

export function AppStateProvider({
  initialDataset,
  children,
}: {
  initialDataset: SocietyDataset;
  children: React.ReactNode;
}) {
  const [lang, setLang] = useState<AppLang>("mr");
  const [dataset, setDataset] = useState<SocietyDataset>(initialDataset);
  const [unitTypeFilter, setUnitTypeFilter] = useState<UnitTypeFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [commandOpen, setCommandOpen] = useState(false);
  const [selectedUnitCode, setSelectedUnitCode] = useState<string | null>(null);
  const [paymentModalUnit, setPaymentModalUnit] = useState<string | null>(null);
  const [ownerContactTarget, setOwnerContactTarget] =
    useState<OwnerContactModalTarget | null>(null);

  const [inventory, setInventory] = useState<InventoryItemRecord[]>(INITIAL_INVENTORY_ITEMS);
  const [documents, setDocuments] = useState<SocietyDocumentRecord[]>(INITIAL_DOCUMENTS);
  const [notices, setNotices] = useState<NoticeRecord[]>(INITIAL_NOTICES);
  const [meetings, setMeetings] = useState<MeetingRecord[]>(INITIAL_MEETINGS);

  const openUnitDrawer = useCallback((unitCodeNorm: string) => {
    setSelectedUnitCode(unitCodeNorm);
  }, []);
  const closeUnitDrawer = useCallback(() => {
    setSelectedUnitCode(null);
  }, []);

  const openPaymentModal = useCallback((unitCodeNorm?: string) => {
    setPaymentModalUnit(unitCodeNorm || "__SELECT__");
  }, []);
  const closePaymentModal = useCallback(() => {
    setPaymentModalUnit(null);
  }, []);

  const openOwnerContactModal = useCallback((target: OwnerContactModalTarget) => {
    setOwnerContactTarget(target);
  }, []);
  const closeOwnerContactModal = useCallback(() => {
    setOwnerContactTarget(null);
  }, []);

  const saveOwnerContact = useCallback(
    async (input: SaveOwnerContactInput): Promise<OwnerContact | null> => {
      try {
        const res = await fetch("/api/owners/contact", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          toast.error(
            errData.error ||
              (lang === "mr"
                ? "संपर्क तपशील जतन करता आले नाहीत"
                : "Failed to save contact details")
          );
          return null;
        }
        const saved = await res.json();
        const savedContact = saved.contact as OwnerContact;

        setDataset((prev) => {
          const nextUnits = prev.units.map((u) => {
            let changed = false;
            const nextOwners = u.owners.map((o) => {
              const idMatch =
                savedContact.owner_id && o.owner_id && o.owner_id === savedContact.owner_id;
              const normMatch = o.name_norm === input.full_name_norm;
              if (idMatch || normMatch) {
                changed = true;
                return {
                  ...o,
                  owner_id: savedContact.owner_id ?? o.owner_id ?? null,
                  contact: savedContact,
                };
              }
              return o;
            });

            if (!changed && u.primary_owner_norm === input.full_name_norm) {
              return {
                ...u,
                owners: [
                  {
                    owner_id: savedContact.owner_id,
                    name_mr: input.full_name_mr,
                    name_norm: input.full_name_norm,
                    role: "PRIMARY" as const,
                    contact: savedContact,
                  },
                ],
              };
            }

            return changed ? { ...u, owners: nextOwners } : u;
          });

          const nextAudit: AuditLogRecord = {
            id: `audit-${Date.now()}`,
            actor_email: "secretary@vakratundplaza.chs",
            table_name: "owners",
            record_id: savedContact.owner_id || input.full_name_norm,
            action: "UPDATE",
            old_data: null,
            new_data: {
              owner: input.full_name_mr,
              phone: savedContact.phone,
              city: savedContact.city,
              pincode: savedContact.pincode,
              persisted_to_supabase: Boolean(saved.persisted),
            },
            created_at: new Date().toISOString(),
          };

          return recomputeDataset(
            prev,
            nextUnits,
            prev.payments,
            prev.flags,
            [nextAudit, ...prev.auditLogs],
            prev.passbookAdjustments
          );
        });

        toast.success(
          lang === "mr"
            ? `${input.full_name_mr}: संपर्क व पत्ता जतन झाला`
            : `${input.full_name_mr}: contact & address saved`,
          {
            description: saved.persisted
              ? lang === "mr"
                ? "Supabase डेटाबेस आणि ऑडिट लॉगमध्ये जतन केले."
                : "Saved to Supabase & audit log."
              : lang === "mr"
              ? "सत्र प्रिव्ह्यूमध्ये अद्यतनित (कायमस्वरूपी जतन करण्यासाठी Supabase कनेक्ट करा)."
              : "Updated in live preview session (connect Supabase to persist permanently).",
          }
        );

        return savedContact;
      } catch {
        toast.error(lang === "mr" ? "नेटवर्क त्रुटी" : "Network error");
        return null;
      }
    },
    [lang]
  );

  const recordPayment = useCallback(
    async (input: NewPaymentInput): Promise<PaymentRecord | null> => {
      const targetUnit = dataset.units.find((u) => u.unit_code_norm === input.unit_code_norm);
      if (!targetUnit) {
        toast.error(lang === "mr" ? "युनिट सापडले नाही" : "Unit not found");
        return null;
      }

      try {
        const res = await fetch("/api/payments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          toast.error(errData.error || "Failed to record payment");
          return null;
        }
        const saved = await res.json();

        const newPayment: PaymentRecord = {
          id: saved.payment?.id || `pay-${Date.now()}`,
          unit_code_norm: targetUnit.unit_code_norm,
          unit_label_mr: targetUnit.unit_label_mr,
          owner_display_mr: targetUnit.primary_owner_display_mr,
          billing_period_code: input.billing_period_code,
          amount: input.amount,
          payment_date: input.payment_date,
          mode: input.mode,
          receipt_no: input.receipt_no,
          bank_ref: input.bank_ref || null,
          remarks: input.remarks || null,
          is_opening_import: false,
          is_advance: Boolean(input.is_advance || targetUnit.net_balance - input.amount < 0),
          verified_at: null,
        };

        const nextUnits = dataset.units.map((u) => {
          if (u.unit_code_norm !== targetUnit.unit_code_norm) return u;
          const live_paid_total = u.live_paid_total + input.amount;
          const current_year_paid = u.current_year_paid_import + live_paid_total;
          const total_paid = u.paid_fy22_26 + current_year_paid;
          const net_balance = u.arrears_fy22_26 + u.demand_h1_26_27 - current_year_paid;
          const zero_paid_ever = total_paid === 0;
          const status: UnitMatrixRow["status"] =
            net_balance < 0
              ? "ADVANCE"
              : net_balance === 0
              ? "CLEAR"
              : u.zero_paid_fy22_26
              ? "ZERO_PAID"
              : "PENDING";
          return {
            ...u,
            live_paid_total,
            current_year_paid,
            total_paid,
            net_balance,
            zero_paid_ever,
            status,
          };
        });

        const nextAudit: AuditLogRecord = {
          id: `audit-${Date.now()}`,
          actor_email: "secretary@vakratundplaza.chs",
          table_name: "payments",
          record_id: newPayment.id,
          action: "INSERT",
          old_data: { unit: targetUnit.unit_label_mr, net_balance: targetUnit.net_balance },
          new_data: {
            unit: targetUnit.unit_label_mr,
            amount: input.amount,
            mode: input.mode,
            receipt_no: input.receipt_no,
            net_balance: targetUnit.net_balance - input.amount,
            persisted_to_supabase: Boolean(saved.persisted),
          },
          created_at: new Date().toISOString(),
        };

        setDataset((prev) =>
          recomputeDataset(
            prev,
            nextUnits,
            [newPayment, ...prev.payments],
            prev.flags,
            [nextAudit, ...prev.auditLogs],
            prev.passbookAdjustments
          )
        );

        toast.success(
          lang === "mr"
            ? `${targetUnit.unit_label_mr}: ₹${input.amount.toLocaleString("en-IN")} जमा नोंद झाली`
            : `${targetUnit.unit_label_mr}: ₹${input.amount.toLocaleString("en-IN")} payment recorded`,
          {
            description: saved.persisted
              ? "Saved to Supabase & audit log."
              : "Updated in live preview session (connect Supabase to persist permanently).",
          }
        );

        return newPayment;
      } catch {
        toast.error(lang === "mr" ? "नेटवर्क त्रुटी" : "Network error");
        return null;
      }
    },
    [dataset, lang]
  );

  const toggleFlagResolved = useCallback((flagId: string) => {
    setDataset((prev) => {
      const target = prev.flags.find((f) => f.id === flagId);
      if (!target) return prev;
      const nextResolved = !target.is_resolved;
      const nextFlags = prev.flags.map((f) =>
        f.id === flagId ? { ...f, is_resolved: nextResolved } : f
      );
      const flagsByUnit = new Map<string, UnitFlagRecord[]>();
      for (const fl of nextFlags) {
        const list = flagsByUnit.get(fl.unit_code_norm) || [];
        list.push(fl);
        flagsByUnit.set(fl.unit_code_norm, list);
      }
      const nextUnits = prev.units.map((u) => {
        const uFlags = flagsByUnit.get(u.unit_code_norm) || [];
        return {
          ...u,
          flags: uFlags,
          open_action_flags: uFlags.filter(
            (f) => !f.is_resolved && ["CLAIMED_PAID", "FOLLOW_UP", "SPELLING_REVIEW", "DISPUTE"].includes(f.flag_type)
          ).length,
          has_claimed_paid: uFlags.some((f) => f.flag_type === "CLAIMED_PAID" && !f.is_resolved),
          has_follow_up: uFlags.some((f) => f.flag_type === "FOLLOW_UP" && !f.is_resolved),
          has_spelling_review: uFlags.some((f) => f.flag_type === "SPELLING_REVIEW" && !f.is_resolved),
        };
      });
      const nextAudit: AuditLogRecord = {
        id: `audit-${Date.now()}`,
        actor_email: "secretary@vakratundplaza.chs",
        table_name: "unit_flags",
        record_id: flagId,
        action: "VERIFY",
        old_data: { is_resolved: target.is_resolved },
        new_data: { is_resolved: nextResolved, unit: target.unit_label_mr },
        created_at: new Date().toISOString(),
      };
      return recomputeDataset(prev, nextUnits, prev.payments, nextFlags, [nextAudit, ...prev.auditLogs], prev.passbookAdjustments);
    });
    toast.success(lang === "mr" ? "तपासणी स्थिती अद्यतनित झाली" : "Verification flag updated");
  }, [lang]);

  const addPassbookAdjustment = useCallback((adj: Omit<PassbookAdjustment, "id">) => {
    const newAdj: PassbookAdjustment = { ...adj, id: `adj-${Date.now()}` };
    setDataset((prev) => ({
      ...prev,
      passbookAdjustments: [newAdj, ...prev.passbookAdjustments],
      auditLogs: [
        {
          id: `audit-${Date.now()}`,
          actor_email: "secretary@vakratundplaza.chs",
          table_name: "passbook_adjustments",
          record_id: newAdj.id,
          action: "INSERT",
          old_data: null,
          new_data: { ...adj },
          created_at: new Date().toISOString(),
        },
        ...prev.auditLogs,
      ],
    }));
    toast.success(lang === "mr" ? "पासबुक समायोजन नोंदवले" : "Passbook adjustment added");
  }, [lang]);

  const addInventoryItem = useCallback((item: Omit<InventoryItemRecord, "id">) => {
    setInventory((prev) => [{ ...item, id: `inv-${Date.now()}` }, ...prev]);
    toast.success(lang === "mr" ? "नवीन मालमत्ता नोंदवली" : "Asset added to register");
  }, [lang]);

  const adjustInventoryQty = useCallback((id: string, delta: number, reason: string) => {
    setInventory((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, quantity: Math.max(0, item.quantity + delta), notes: `${item.notes} [${delta >= 0 ? "+" : ""}${delta}: ${reason}]`.trim() }
          : item
      )
    );
    toast.success(lang === "mr" ? "साठा अद्यतनित झाला" : "Stock movement recorded");
  }, [lang]);

  const addDocument = useCallback((doc: Omit<SocietyDocumentRecord, "id">) => {
    setDocuments((prev) => [{ ...doc, id: `doc-${Date.now()}` }, ...prev]);
    toast.success(lang === "mr" ? "दस्तऐवज संग्रहात जोडला" : "Document added to vault");
  }, [lang]);

  const addNotice = useCallback((notice: Omit<NoticeRecord, "id">) => {
    setNotices((prev) => [{ ...notice, id: `not-${Date.now()}` }, ...prev]);
    toast.success(lang === "mr" ? "सूचना प्रकाशित केली" : "Notice published");
  }, [lang]);

  const addMeeting = useCallback((meeting: Omit<MeetingRecord, "id">) => {
    setMeetings((prev) => [{ ...meeting, id: `mtg-${Date.now()}` }, ...prev]);
    toast.success(lang === "mr" ? "बैठक नोंदवली" : "Meeting logged");
  }, [lang]);

  const value = useMemo<AppStateContextValue>(
    () => ({
      lang,
      setLang,
      t: getDict(lang),
      dataset,
      unitTypeFilter,
      setUnitTypeFilter,
      statusFilter,
      setStatusFilter,
      searchQuery,
      setSearchQuery,
      commandOpen,
      setCommandOpen,
      selectedUnitCode,
      openUnitDrawer,
      closeUnitDrawer,
      paymentModalUnit,
      openPaymentModal,
      closePaymentModal,
      ownerContactTarget,
      openOwnerContactModal,
      closeOwnerContactModal,
      saveOwnerContact,
      recordPayment,
      toggleFlagResolved,
      addPassbookAdjustment,
      inventory,
      addInventoryItem,
      adjustInventoryQty,
      documents,
      addDocument,
      notices,
      addNotice,
      meetings,
      addMeeting,
    }),
    [
      lang,
      dataset,
      unitTypeFilter,
      statusFilter,
      searchQuery,
      commandOpen,
      selectedUnitCode,
      openUnitDrawer,
      closeUnitDrawer,
      paymentModalUnit,
      openPaymentModal,
      closePaymentModal,
      ownerContactTarget,
      openOwnerContactModal,
      closeOwnerContactModal,
      saveOwnerContact,
      recordPayment,
      toggleFlagResolved,
      addPassbookAdjustment,
      inventory,
      addInventoryItem,
      adjustInventoryQty,
      documents,
      addDocument,
      notices,
      addNotice,
      meetings,
      addMeeting,
    ]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error("useAppState must be used inside AppStateProvider");
  }
  return ctx;
}
