export type AppLang = "mr" | "en";
export type UnitType = "FLAT" | "SHOP";
export type SectionCode = "FLAT_101_222" | "SHOP_01_34" | "SHOP_35_52";
export type UnitStatus = "ZERO_PAID" | "PENDING" | "CLEAR" | "ADVANCE";
export type FlagType = "CLAIMED_PAID" | "FOLLOW_UP" | "VERIFIED_TICK" | "SPELLING_REVIEW" | "DISPUTE" | "NOTE";
export type FlagSeverity = "HIGH" | "MEDIUM" | "LOW" | "INFO";
export type PaymentMode = "UPI" | "CASH" | "BANK" | "CHEQUE" | "OPENING_CREDIT" | "CURRENT_YEAR_IMPORT";
export type AppRole = "SECRETARY" | "CHAIRMAN" | "TREASURER" | "MEMBER";

export interface BillingPeriodSpec {
  code: "FY22-23" | "FY23-24" | "FY24-25" | "FY25-26" | "H1_26_27";
  label_mr: string;
  label_en: string;
  short_label: string;
  start_date: string;
  end_date: string;
  months_count: number;
  monthly_rate: number;
  standard_demand: number;
  is_current_period: boolean;
  sort_order: number;
}

export interface UnitFlagRecord {
  id: string;
  unit_code_norm: string;
  unit_label_mr: string;
  owner_display_mr: string;
  flag_type: FlagType;
  severity: FlagSeverity;
  title_mr: string;
  title_en: string;
  note_text: string;
  raw_remark: string | null;
  is_resolved: boolean;
  created_at: string;
}

export interface OwnerContact {
  owner_id: string | null;
  full_name_mr: string;
  full_name_norm: string;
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

export interface OwnerLinkRecord {
  owner_id?: string | null;
  name_mr: string;
  name_norm: string;
  role: "PRIMARY" | "CO_OWNER" | "TRANSFEREE";
  contact?: OwnerContact | null;
}

export interface UnitMatrixRow {
  unit_id: string;
  unit_code_norm: string;
  unit_label_mr: string;
  unit_type: UnitType;
  section_code: SectionCode;
  floor_label: string;
  sort_order: number;
  primary_owner_display_mr: string;
  primary_owner_norm: string;
  owners: OwnerLinkRecord[];
  owners_text: string;
  raw_remark: string | null;
  // Standard demand
  demand_fy22_23: number;
  demand_fy23_24: number;
  demand_fy24_25: number;
  demand_fy25_26: number;
  demand_h1_26_27: number;
  // Arrears from जुनी यादी
  arrears_fy22_23: number;
  arrears_fy23_24: number;
  arrears_fy24_25: number;
  arrears_fy25_26: number;
  // Paid / Credit from Sheet1
  paid_fy22_23: number;
  paid_fy23_24: number;
  paid_fy24_25: number;
  paid_fy25_26: number;
  // Totals
  billed_fy22_26: number;
  arrears_fy22_26: number;
  paid_fy22_26: number;
  current_year_paid_import: number;
  live_paid_total: number;
  current_year_paid: number;
  gross_billed: number;
  total_paid: number;
  net_balance: number;
  // Flags & status
  zero_paid_fy22_26: boolean;
  zero_paid_ever: boolean;
  status: UnitStatus;
  open_action_flags: number;
  has_claimed_paid: boolean;
  has_follow_up: boolean;
  has_spelling_review: boolean;
  has_verified_tick: boolean;
  flag_types: FlagType[];
  flags: UnitFlagRecord[];
}

export interface OwnerExposureRow {
  owner_id?: string | null;
  primary_owner_norm: string;
  owner_display_mr: string;
  contact?: OwnerContact | null;
  unit_count: number;
  flat_count: number;
  shop_count: number;
  zero_paid_unit_count: number;
  unit_labels_mr: string[];
  unit_codes_norm: string[];
  units: UnitMatrixRow[];
  total_billed: number;
  total_paid: number;
  total_arrears_fy22_26: number;
  total_current_year_paid: number;
  net_balance: number;
}

export interface SectionTotalRow {
  section_key: SectionCode | "GRAND_TOTAL";
  unit_count: number;
  billed_fy22_26: number;
  billed_h1_26_27: number;
  gross_billed: number;
  arrears_fy22_23: number;
  arrears_fy23_24: number;
  arrears_fy24_25: number;
  arrears_fy25_26: number;
  arrears_fy22_26: number;
  paid_fy22_26: number;
  current_year_paid: number;
  total_paid: number;
  net_balance: number;
  pending_count: number;
  clear_count: number;
  advance_count: number;
  zero_paid_count: number;
}

export interface ZeroPaidSummary {
  zero_paid_fy22_26_units: number;
  zero_paid_flats: number;
  zero_paid_shops: number;
  zero_paid_ever_units: number;
  zero_paid_ever_exposure: number;
  zero_paid_fy22_26_paid_curr_units: number;
  zero_paid_fy22_26_paid_curr_exposure: number;
  combined_zero_paid_exposure: number;
  total_net_outstanding: number;
}

export interface PassbookSnapshot {
  id: string;
  snapshot_date: string;
  label_mr: string;
  label_en: string;
  total_inflow: number;
  source_cell: string;
  notes: string;
}

export interface PassbookAdjustment {
  id: string;
  adjustment_type: "BANK_INTEREST" | "PENALTY" | "UNALLOCATED_DEPOSIT" | "BANK_CHARGE" | "RECON_NOTE";
  amount: number;
  description: string;
  txn_date: string;
}

export interface PaymentRecord {
  id: string;
  unit_code_norm: string;
  unit_label_mr: string;
  owner_display_mr: string;
  billing_period_code: string | null;
  amount: number;
  payment_date: string;
  mode: PaymentMode;
  receipt_no: string;
  bank_ref: string | null;
  remarks: string | null;
  is_opening_import: boolean;
  is_advance: boolean;
  verified_at: string | null;
}

export interface AuditLogRecord {
  id: string;
  actor_email: string;
  table_name: string;
  record_id: string;
  action: "INSERT" | "UPDATE" | "DELETE" | "IMPORT" | "VERIFY";
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  created_at: string;
}

export interface InventoryItemRecord {
  id: string;
  asset_code: string;
  name_mr: string;
  name_en: string;
  category: string;
  location: string;
  quantity: number;
  unit_measure: string;
  condition: "EXCELLENT" | "GOOD" | "FAIR" | "REPAIR_NEEDED" | "RETIRED";
  purchase_date: string;
  purchase_cost: number;
  useful_life_years: number;
  amc_vendor: string;
  amc_renewal_date: string | null;
  notes: string;
}

export interface SocietyDocumentRecord {
  id: string;
  title_mr: string;
  title_en: string;
  category: "AGM_MINUTES" | "AUDIT_REPORT" | "EXCEL_ARCHIVE" | "BYLAWS" | "BANK_PASSBOOK" | "AMC_CONTRACT" | "OTHER";
  file_name: string;
  file_size_label: string;
  document_date: string;
  storage_path: string;
}

export interface NoticeRecord {
  id: string;
  title_mr: string;
  title_en: string;
  body_mr: string;
  body_en: string;
  priority: "URGENT" | "IMPORTANT" | "NORMAL";
  published_at: string;
  is_pinned: boolean;
}

export interface MeetingRecord {
  id: string;
  meeting_type: "AGM" | "SGM" | "COMMITTEE" | "EMERGENCY";
  title_mr: string;
  title_en: string;
  meeting_date: string;
  venue: string;
  agenda: string;
  resolutions_summary: string;
  attendance_count: number;
}

export interface SocietyDataset {
  sourceMode: "SUPABASE" | "EXCEL_LOCAL" | "DEMO_FALLBACK";
  asOfDate: string;
  societyNameMr: string;
  societyNameEn: string;
  units: UnitMatrixRow[];
  owners: OwnerExposureRow[];
  sectionTotals: Record<SectionCode | "GRAND_TOTAL", SectionTotalRow>;
  zeroPaidSummary: ZeroPaidSummary;
  passbook: PassbookSnapshot;
  passbookAdjustments: PassbookAdjustment[];
  flags: UnitFlagRecord[];
  payments: PaymentRecord[];
  auditLogs: AuditLogRecord[];
  distinctOwnerCount: number;
  reconciliationChecks: Array<{
    name: string;
    expected: string;
    actual: string;
    passed: boolean;
  }>;
  warnings: string[];
}
