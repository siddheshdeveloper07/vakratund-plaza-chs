import { cache } from "react";
import fs from "fs";
import path from "path";
import { buildSocietyDataset, parseExcelFiles, resolveExcelPaths } from "./excel-parser";
import { createServerSupabaseClient, isSupabaseConfiguredServer } from "./supabase/server";
import type {
  AuditLogRecord,
  OwnerContact,
  OwnerExposureRow,
  OwnerLinkRecord,
  PassbookSnapshot,
  PaymentRecord,
  SectionCode,
  SectionTotalRow,
  SocietyDataset,
  UnitFlagRecord,
  UnitMatrixRow,
  ZeroPaidSummary,
} from "./types";

const SUPABASE_CACHE_TTL_MS = 60_000;
const MAX_USER_CACHE_ENTRIES = 50;

interface CachedDatasetEntry {
  dataset: SocietyDataset;
  expiresAt: number;
}

interface ExcelCacheEntry {
  key: string;
  dataset: SocietyDataset;
}

const globalCache = globalThis as unknown as {
  __vpSupabaseDatasetCache?: Map<string, CachedDatasetEntry>;
  __vpExcelDatasetCache?: ExcelCacheEntry;
};

function getSupabaseCache(): Map<string, CachedDatasetEntry> {
  if (!globalCache.__vpSupabaseDatasetCache) {
    globalCache.__vpSupabaseDatasetCache = new Map();
  }
  return globalCache.__vpSupabaseDatasetCache;
}

/**
 * Clears cached Supabase datasets (either for one user or everyone).
 * Called after mutations like recording a new payment.
 */
export function invalidateDatasetCache(userId?: string): void {
  const map = getSupabaseCache();
  if (userId) {
    map.delete(userId);
  } else {
    map.clear();
  }
}

function buildSectionTotal(
  sectionKey: SectionCode | "GRAND_TOTAL",
  rows: UnitMatrixRow[]
): SectionTotalRow {
  return {
    section_key: sectionKey,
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
  };
}

function buildZeroPaidSummary(
  units: UnitMatrixRow[],
  grandTotalNet: number
): ZeroPaidSummary {
  const zpRows = units.filter((r) => r.zero_paid_fy22_26);
  const zpEver = units.filter((r) => r.zero_paid_ever);
  const zpOnlyCurr = units.filter((r) => r.zero_paid_fy22_26 && !r.zero_paid_ever);
  return {
    zero_paid_fy22_26_units: zpRows.length,
    zero_paid_flats: zpRows.filter((r) => r.unit_type === "FLAT").length,
    zero_paid_shops: zpRows.filter((r) => r.unit_type === "SHOP").length,
    zero_paid_ever_units: zpEver.length,
    zero_paid_ever_exposure: zpEver.reduce((s, r) => s + r.net_balance, 0),
    zero_paid_fy22_26_paid_curr_units: zpOnlyCurr.length,
    zero_paid_fy22_26_paid_curr_exposure: zpOnlyCurr.reduce((s, r) => s + r.net_balance, 0),
    combined_zero_paid_exposure: zpRows.reduce((s, r) => s + r.net_balance, 0),
    total_net_outstanding: grandTotalNet,
  };
}

function buildEmptyDemoDataset(): SocietyDataset {
  const emptySection = (key: SectionCode | "GRAND_TOTAL"): SectionTotalRow =>
    buildSectionTotal(key, []);

  return {
    sourceMode: "DEMO_FALLBACK",
    asOfDate: "2026-09-30",
    societyNameMr: "वक्रतुंड प्लाझा सहकारी गृहनिर्माण संस्था मर्यादित",
    societyNameEn: "Vakratund Plaza Co-operative Housing Society Ltd.",
    units: [],
    owners: [],
    sectionTotals: {
      FLAT_101_222: emptySection("FLAT_101_222"),
      SHOP_01_34: emptySection("SHOP_01_34"),
      SHOP_35_52: emptySection("SHOP_35_52"),
      GRAND_TOTAL: emptySection("GRAND_TOTAL"),
    },
    zeroPaidSummary: buildZeroPaidSummary([], 0),
    passbook: {
      id: "pb-demo",
      snapshot_date: "2026-09-30",
      label_mr: "पासबुक आवक",
      label_en: "Passbook Inflow",
      total_inflow: 0,
      source_cell: "C94",
      notes: "Place Excel files in ./data/ or configure Supabase in .env.local",
    },
    passbookAdjustments: [],
    flags: [],
    payments: [],
    auditLogs: [],
    distinctOwnerCount: 0,
    reconciliationChecks: [],
    warnings: ["Neither Supabase credentials nor local data/*.xlsx files were found."],
  };
}

async function loadLocalExcelCached(): Promise<SocietyDataset | null> {
  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) return null;

  const { outstandingPath, creditPath } = resolveExcelPaths(process.cwd());
  const outStat = fs.statSync(outstandingPath);
  const creditStat = fs.statSync(creditPath);
  const cacheKey = `${outstandingPath}:${outStat.mtimeMs}|${creditPath}:${creditStat.mtimeMs}`;

  if (globalCache.__vpExcelDatasetCache?.key === cacheKey) {
    return globalCache.__vpExcelDatasetCache.dataset;
  }

  const bundle = await parseExcelFiles(outstandingPath, creditPath);
  const dataset = buildSocietyDataset(bundle, "EXCEL_LOCAL");
  globalCache.__vpExcelDatasetCache = { key: cacheKey, dataset };
  return dataset;
}

/**
 * Authoritative server-side loader.
 * 1) Queries Supabase PostgreSQL views when env vars are configured (cached per user for 60s).
 *    Computes section totals & zero-paid rollups in-memory from the fetched matrix rows to
 *    avoid two redundant Postgres view re-evaluations.
 * 2) Otherwise parses `./data/*.xlsx` on the server (cached by file mtimeMs).
 * 3) Otherwise returns empty demo fallback notice.
 */
export const loadSocietyDataset = cache(async (): Promise<SocietyDataset> => {
  if (isSupabaseConfiguredServer()) {
    try {
      const supabase = await createServerSupabaseClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return buildEmptyDemoDataset();
      }

      // Per-user cache preserves strict RLS isolation across accounts.
      const userCache = getSupabaseCache();
      const cached = userCache.get(user.id);
      if (cached && cached.expiresAt > Date.now()) {
        return cached.dataset;
      }

      const [
        { data: matrixRows, error: mErr },
        { data: flagRows },
        { data: pbRows },
        { data: payRows },
        { data: auditRows },
        unitOwnersRes,
      ] = await Promise.all([
        supabase.from("v_unit_arrears_matrix").select("*").order("sort_order"),
        supabase
          .from("unit_flags")
          .select(
            "id, flag_type, severity, title_mr, title_en, note_text, raw_remark, is_resolved, created_at, units(unit_code_norm, unit_label_mr, primary_owner_display_mr)"
          )
          .order("created_at", { ascending: false }),
        supabase
          .from("passbook_snapshots")
          .select("id, snapshot_date, label_mr, label_en, total_inflow, source_cell, notes")
          .order("snapshot_date", { ascending: false })
          .limit(1),
        supabase
          .from("payments")
          .select(
            "id, amount, payment_date, mode, receipt_no, bank_ref, remarks, is_opening_import, is_advance, verified_at, units(unit_code_norm, unit_label_mr, primary_owner_display_mr), billing_periods(code)"
          )
          .order("payment_date", { ascending: false })
          .limit(300),
        supabase
          .from("audit_logs")
          .select("id, actor_email, table_name, record_id, action, old_data, new_data, created_at")
          .order("created_at", { ascending: false })
          .limit(100),
        supabase
          .from("unit_owners")
          .select(
            "unit_id, role, is_active, owners(id, full_name_mr, full_name_norm, phone, alternate_phone, whatsapp_number, email, whatsapp_opt_in, address_line1, address_line2, city, state, pincode, is_resident, notes)"
          )
          .eq("is_active", true),
      ]);

      // Resilient fallback if migration 004_owner_contacts.sql hasn't been applied yet
      let unitOwnerRows = (unitOwnersRes.data || []) as Array<Record<string, unknown>>;
      if (unitOwnersRes.error && unitOwnersRes.error.code === "42703") {
        console.warn("Owner contact columns not found yet; run 004_owner_contacts.sql to enable address fields.");
        const { data: legacyRows } = await supabase
          .from("unit_owners")
          .select(
            "unit_id, role, is_active, owners(id, full_name_mr, full_name_norm, phone, email, whatsapp_opt_in, notes)"
          )
          .eq("is_active", true);
        unitOwnerRows = (legacyRows || []) as Array<Record<string, unknown>>;
      } else if (unitOwnersRes.error) {
        console.warn("Could not load unit_owners:", unitOwnersRes.error.message);
      }

      if (mErr || !matrixRows || matrixRows.length === 0) {
        console.warn("Supabase query empty or failed, falling back to local Excel:", mErr);
      } else {
        const flags: UnitFlagRecord[] = (flagRows || []).map((f: Record<string, unknown>) => {
          const u = (f.units as Record<string, string>) || {};
          return {
            id: String(f.id),
            unit_code_norm: u.unit_code_norm || "",
            unit_label_mr: u.unit_label_mr || "",
            owner_display_mr: u.primary_owner_display_mr || "",
            flag_type: f.flag_type as UnitFlagRecord["flag_type"],
            severity: f.severity as UnitFlagRecord["severity"],
            title_mr: String(f.title_mr || ""),
            title_en: String(f.title_en || ""),
            note_text: String(f.note_text || ""),
            raw_remark: (f.raw_remark as string) || null,
            is_resolved: Boolean(f.is_resolved),
            created_at: String(f.created_at),
          };
        });

        const flagsByCode = new Map<string, UnitFlagRecord[]>();
        for (const fl of flags) {
          const list = flagsByCode.get(fl.unit_code_norm) || [];
          list.push(fl);
          flagsByCode.set(fl.unit_code_norm, list);
        }

        const roleRank: Record<OwnerLinkRecord["role"], number> = {
          PRIMARY: 0,
          CO_OWNER: 1,
          TRANSFEREE: 2,
        };
        const ownersByUnitId = new Map<string, OwnerLinkRecord[]>();
        for (const uo of unitOwnerRows) {
          const oRaw = uo.owners as Record<string, unknown> | null;
          if (!oRaw) continue;
          const unitId = String(uo.unit_id);
          const role = (uo.role as OwnerLinkRecord["role"]) || "PRIMARY";
          const contact: OwnerContact = {
            owner_id: String(oRaw.id),
            full_name_mr: String(oRaw.full_name_mr || ""),
            full_name_norm: String(oRaw.full_name_norm || ""),
            phone: (oRaw.phone as string) || null,
            alternate_phone: (oRaw.alternate_phone as string) || null,
            whatsapp_number: (oRaw.whatsapp_number as string) || null,
            email: (oRaw.email as string) || null,
            whatsapp_opt_in: oRaw.whatsapp_opt_in !== false,
            address_line1: (oRaw.address_line1 as string) || null,
            address_line2: (oRaw.address_line2 as string) || null,
            city: (oRaw.city as string) || null,
            state: (oRaw.state as string) || null,
            pincode: (oRaw.pincode as string) || null,
            is_resident: Boolean(oRaw.is_resident),
            notes: (oRaw.notes as string) || null,
          };
          const list = ownersByUnitId.get(unitId) || [];
          list.push({
            owner_id: contact.owner_id,
            name_mr: contact.full_name_mr,
            name_norm: contact.full_name_norm,
            role,
            contact,
          });
          ownersByUnitId.set(unitId, list);
        }
        for (const list of ownersByUnitId.values()) {
          list.sort((a, b) => (roleRank[a.role] ?? 9) - (roleRank[b.role] ?? 9));
        }

        const units: UnitMatrixRow[] = matrixRows.map((r: Record<string, unknown>) => {
          const unitId = String(r.unit_id);
          const linkedOwners = ownersByUnitId.get(unitId);
          return {
          unit_id: unitId,
          unit_code_norm: String(r.unit_code_norm),
          unit_label_mr: String(r.unit_label_mr),
          unit_type: r.unit_type as "FLAT" | "SHOP",
          section_code: r.section_code as SectionCode,
          floor_label: String(r.floor_label || ""),
          sort_order: Number(r.sort_order),
          primary_owner_display_mr: String(r.primary_owner_display_mr),
          primary_owner_norm: String(r.primary_owner_norm),
          owners:
            linkedOwners && linkedOwners.length > 0
              ? linkedOwners
              : [
                  {
                    owner_id: null,
                    name_mr: String(r.primary_owner_display_mr),
                    name_norm: String(r.primary_owner_norm),
                    role: "PRIMARY",
                    contact: null,
                  },
                ],
          owners_text: String(r.primary_owner_display_mr),
          raw_remark: (r.raw_remark as string) || null,
          demand_fy22_23: Number(r.demand_fy22_23),
          demand_fy23_24: Number(r.demand_fy23_24),
          demand_fy24_25: Number(r.demand_fy24_25),
          demand_fy25_26: Number(r.demand_fy25_26),
          demand_h1_26_27: Number(r.demand_h1_26_27),
          arrears_fy22_23: Number(r.arrears_fy22_23),
          arrears_fy23_24: Number(r.arrears_fy23_24),
          arrears_fy24_25: Number(r.arrears_fy24_25),
          arrears_fy25_26: Number(r.arrears_fy25_26),
          paid_fy22_23: Number(r.paid_fy22_23),
          paid_fy23_24: Number(r.paid_fy23_24),
          paid_fy24_25: Number(r.paid_fy24_25),
          paid_fy25_26: Number(r.paid_fy25_26),
          billed_fy22_26: Number(r.billed_fy22_26),
          arrears_fy22_26: Number(r.arrears_fy22_26),
          paid_fy22_26: Number(r.paid_fy22_26),
          current_year_paid_import: Number(r.current_year_paid_import),
          live_paid_total: Number(r.live_paid_total),
          current_year_paid: Number(r.current_year_paid),
          gross_billed: Number(r.gross_billed),
          total_paid: Number(r.total_paid),
          net_balance: Number(r.net_balance),
          zero_paid_fy22_26: Boolean(r.zero_paid_fy22_26),
          zero_paid_ever: Boolean(r.zero_paid_ever),
          status: r.status as UnitMatrixRow["status"],
          open_action_flags: Number(r.open_action_flags),
          has_claimed_paid: Boolean(r.has_claimed_paid),
          has_follow_up: Boolean(r.has_follow_up),
          has_spelling_review: Boolean(r.has_spelling_review),
          has_verified_tick: Boolean(r.has_verified_tick),
          flag_types: (r.flag_types as UnitMatrixRow["flag_types"]) || [],
          flags: flagsByCode.get(String(r.unit_code_norm)) || [],
          };
        });

        // Build owner rollup directly from matrix units so accordion rows carry live units & contact info
        const ownerMap = new Map<string, OwnerExposureRow>();
        for (const u of units) {
          const primaryLink =
            u.owners.find((o) => o.role === "PRIMARY") || u.owners[0] || null;
          const ex = ownerMap.get(u.primary_owner_norm);
          if (!ex) {
            ownerMap.set(u.primary_owner_norm, {
              owner_id: primaryLink?.owner_id ?? null,
              primary_owner_norm: u.primary_owner_norm,
              owner_display_mr: u.primary_owner_display_mr,
              contact: primaryLink?.contact ?? null,
              unit_count: 1,
              flat_count: u.unit_type === "FLAT" ? 1 : 0,
              shop_count: u.unit_type === "SHOP" ? 1 : 0,
              zero_paid_unit_count: u.zero_paid_fy22_26 ? 1 : 0,
              unit_labels_mr: [u.unit_label_mr],
              unit_codes_norm: [u.unit_code_norm],
              units: [u],
              total_billed: u.gross_billed,
              total_paid: u.total_paid,
              total_arrears_fy22_26: u.arrears_fy22_26,
              total_current_year_paid: u.current_year_paid,
              net_balance: u.net_balance,
            });
          } else {
            if (!ex.owner_id && primaryLink?.owner_id) {
              ex.owner_id = primaryLink.owner_id;
            }
            if (!ex.contact && primaryLink?.contact) {
              ex.contact = primaryLink.contact;
            }
            ex.unit_count += 1;
            if (u.unit_type === "FLAT") ex.flat_count += 1;
            else ex.shop_count += 1;
            if (u.zero_paid_fy22_26) ex.zero_paid_unit_count += 1;
            ex.unit_labels_mr.push(u.unit_label_mr);
            ex.unit_codes_norm.push(u.unit_code_norm);
            ex.units.push(u);
            ex.total_billed += u.gross_billed;
            ex.total_paid += u.total_paid;
            ex.total_arrears_fy22_26 += u.arrears_fy22_26;
            ex.total_current_year_paid += u.current_year_paid;
            ex.net_balance += u.net_balance;
          }
        }
        const owners = Array.from(ownerMap.values()).sort(
          (a, b) => b.net_balance - a.net_balance || b.unit_count - a.unit_count
        );

        const sectionTotals: Record<SectionCode | "GRAND_TOTAL", SectionTotalRow> = {
          FLAT_101_222: buildSectionTotal(
            "FLAT_101_222",
            units.filter((u) => u.section_code === "FLAT_101_222")
          ),
          SHOP_01_34: buildSectionTotal(
            "SHOP_01_34",
            units.filter((u) => u.section_code === "SHOP_01_34")
          ),
          SHOP_35_52: buildSectionTotal(
            "SHOP_35_52",
            units.filter((u) => u.section_code === "SHOP_35_52")
          ),
          GRAND_TOTAL: buildSectionTotal("GRAND_TOTAL", units),
        };

        const zeroPaidSummary = buildZeroPaidSummary(units, sectionTotals.GRAND_TOTAL.net_balance);

        const pbRec = (pbRows?.[0] as Record<string, unknown>) || null;
        const passbook: PassbookSnapshot = pbRec
          ? {
              id: String(pbRec.id),
              snapshot_date: String(pbRec.snapshot_date),
              label_mr: String(pbRec.label_mr),
              label_en: String(pbRec.label_en),
              total_inflow: Number(pbRec.total_inflow),
              source_cell: String(pbRec.source_cell || "C94"),
              notes: String(pbRec.notes || ""),
            }
          : {
              id: "pb-default",
              snapshot_date: "2026-09-30",
              label_mr: "पासबुक आवक",
              label_en: "Passbook Inflow",
              total_inflow: 910963,
              source_cell: "C94",
              notes: "",
            };

        const payments: PaymentRecord[] = (payRows || []).map((p: Record<string, unknown>) => {
          const u = (p.units as Record<string, string>) || {};
          const bp = (p.billing_periods as Record<string, string>) || {};
          return {
            id: String(p.id),
            unit_code_norm: u.unit_code_norm || "",
            unit_label_mr: u.unit_label_mr || "",
            owner_display_mr: u.primary_owner_display_mr || "",
            billing_period_code: bp.code || null,
            amount: Number(p.amount),
            payment_date: String(p.payment_date),
            mode: p.mode as PaymentRecord["mode"],
            receipt_no: String(p.receipt_no || ""),
            bank_ref: (p.bank_ref as string) || null,
            remarks: (p.remarks as string) || null,
            is_opening_import: Boolean(p.is_opening_import),
            is_advance: Boolean(p.is_advance),
            verified_at: (p.verified_at as string) || null,
          };
        });

        const auditLogs: AuditLogRecord[] = (auditRows || []).map((a: Record<string, unknown>) => ({
          id: String(a.id),
          actor_email: String(a.actor_email || "system"),
          table_name: String(a.table_name),
          record_id: String(a.record_id),
          action: a.action as AuditLogRecord["action"],
          old_data: (a.old_data as Record<string, unknown>) || null,
          new_data: (a.new_data as Record<string, unknown>) || null,
          created_at: String(a.created_at),
        }));

        const dataset: SocietyDataset = {
          sourceMode: "SUPABASE",
          asOfDate: "2026-09-30",
          societyNameMr: "वक्रतुंड प्लाझा सहकारी गृहनिर्माण संस्था मर्यादित",
          societyNameEn: "Vakratund Plaza Co-operative Housing Society Ltd.",
          units,
          owners,
          sectionTotals,
          zeroPaidSummary,
          passbook,
          passbookAdjustments: [],
          flags,
          payments,
          auditLogs,
          distinctOwnerCount: owners.length,
          reconciliationChecks: [],
          warnings: [],
        };

        if (userCache.size >= MAX_USER_CACHE_ENTRIES) {
          const oldestKey = userCache.keys().next().value;
          if (oldestKey) userCache.delete(oldestKey);
        }
        userCache.set(user.id, {
          dataset,
          expiresAt: Date.now() + SUPABASE_CACHE_TTL_MS,
        });

        return dataset;
      }
    } catch (err) {
      if (
        err &&
        typeof err === "object" &&
        "digest" in err &&
        err.digest === "DYNAMIC_SERVER_USAGE"
      ) {
        throw err;
      }
      console.warn("Supabase fetch error, falling back to local Excel:", err);
    }
  }

  // Try live local Excel files (gitignored for member privacy, cached by mtimeMs)
  try {
    const excelDataset = await loadLocalExcelCached();
    if (excelDataset) return excelDataset;
  } catch (err) {
    console.warn("Local Excel parse fallback failed:", err);
  }

  return buildEmptyDemoDataset();
});
