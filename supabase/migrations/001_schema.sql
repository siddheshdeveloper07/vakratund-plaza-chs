-- ============================================================================
-- Vakratund Plaza CHS — Secretary Command Center
-- Migration 001: Core Schema + Audit Log + Phase-2 AppSociety Parity Tables
-- ============================================================================

create extension if not exists "pgcrypto";

-- Custom enums
do $$ begin
  create type app_role as enum ('SECRETARY', 'CHAIRMAN', 'TREASURER', 'MEMBER');
exception when duplicate_object then null; end $$;

do $$ begin
  create type unit_type_enum as enum ('FLAT', 'SHOP');
exception when duplicate_object then null; end $$;

do $$ begin
  create type section_code_enum as enum ('FLAT_101_222', 'SHOP_01_34', 'SHOP_35_52');
exception when duplicate_object then null; end $$;

do $$ begin
  create type owner_role_enum as enum ('PRIMARY', 'CO_OWNER', 'TRANSFEREE');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_mode_enum as enum ('UPI', 'CASH', 'BANK', 'CHEQUE', 'OPENING_CREDIT', 'CURRENT_YEAR_IMPORT');
exception when duplicate_object then null; end $$;

do $$ begin
  create type flag_type_enum as enum ('CLAIMED_PAID', 'FOLLOW_UP', 'VERIFIED_TICK', 'SPELLING_REVIEW', 'DISPUTE', 'NOTE');
exception when duplicate_object then null; end $$;

do $$ begin
  create type flag_severity_enum as enum ('HIGH', 'MEDIUM', 'LOW', 'INFO');
exception when duplicate_object then null; end $$;

do $$ begin
  create type adjustment_type_enum as enum ('BANK_INTEREST', 'PENALTY', 'UNALLOCATED_DEPOSIT', 'BANK_CHARGE', 'RECON_NOTE');
exception when duplicate_object then null; end $$;

-- 1. Import Batches (created early so foreign keys resolve cleanly)
create table if not exists public.import_batches (
  id uuid primary key default gen_random_uuid(),
  batch_key text not null unique,
  outstanding_filename text not null,
  credit_filename text,
  units_count integer not null default 0,
  reconciliation_json jsonb not null default '{}'::jsonb,
  status text not null default 'COMMITTED' check (status in ('DRY_RUN', 'COMMITTED', 'ROLLED_BACK')),
  notes text,
  imported_by uuid references auth.users(id) on delete set null,
  imported_at timestamptz not null default now()
);

-- 2. Units (83 units: 32 Flats + 33 Shops दु/01-34 + 18 Shops दु/35-52)
create table if not exists public.units (
  id uuid primary key default gen_random_uuid(),
  unit_code_norm text not null unique,
  unit_label_mr text not null,
  unit_type unit_type_enum not null,
  section_code section_code_enum not null,
  floor_label text,
  sort_order integer not null,
  area_sqft numeric(10,2),
  primary_owner_display_mr text not null,
  primary_owner_norm text not null,
  raw_remark text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_units_section on public.units(section_code, sort_order);
create index if not exists idx_units_owner_norm on public.units(primary_owner_norm);

-- 3. User Profiles (RBAC mapped to Supabase Auth)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  role app_role not null default 'MEMBER',
  linked_unit_id uuid references public.units(id) on delete set null,
  phone text,
  preferred_lang text not null default 'mr' check (preferred_lang in ('mr', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Owners & Junction Table (supports co-owners / transferees)
create table if not exists public.owners (
  id uuid primary key default gen_random_uuid(),
  full_name_mr text not null,
  full_name_norm text not null unique,
  phone text,
  email text,
  whatsapp_opt_in boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.unit_owners (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id) on delete cascade,
  owner_id uuid not null references public.owners(id) on delete cascade,
  role owner_role_enum not null default 'PRIMARY',
  raw_source_name text not null,
  is_active boolean not null default true,
  effective_from date,
  effective_to date,
  created_at timestamptz not null default now(),
  unique (unit_id, owner_id, role)
);

-- 5. Billing Periods (Flat ₹500/month across all 83 units)
create table if not exists public.billing_periods (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  label_mr text not null,
  label_en text not null,
  short_label text not null,
  start_date date not null,
  end_date date not null,
  months_count integer not null,
  monthly_rate numeric(12,2) not null default 500,
  standard_demand numeric(12,2) not null,
  is_current_period boolean not null default false,
  sort_order integer not null
);

-- 6. Unit Charges (per-unit, per-period master ledger snapshot from जुनी यादी + Sheet1)
create table if not exists public.unit_charges (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id) on delete cascade,
  billing_period_id uuid not null references public.billing_periods(id) on delete cascade,
  demand_amount numeric(12,2) not null,
  arrears_reported numeric(12,2) not null default 0,
  paid_reported numeric(12,2) not null default 0,
  current_year_paid numeric(12,2) not null default 0,
  source_batch_id uuid references public.import_batches(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (unit_id, billing_period_id)
);

create index if not exists idx_unit_charges_unit on public.unit_charges(unit_id);
create index if not exists idx_unit_charges_period on public.unit_charges(billing_period_id);

-- 7. Payments (opening imports + live secretary recorded receipts)
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id) on delete cascade,
  billing_period_id uuid references public.billing_periods(id) on delete set null,
  amount numeric(12,2) not null check (amount > 0),
  payment_date date not null default current_date,
  mode payment_mode_enum not null default 'UPI',
  receipt_no text,
  bank_ref text,
  remarks text,
  is_opening_import boolean not null default false,
  is_advance boolean not null default false,
  verified_by uuid references auth.users(id) on delete set null,
  verified_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  source_batch_id uuid references public.import_batches(id) on delete set null,
  idempotency_key text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_payments_unit on public.payments(unit_id, payment_date desc);

-- 8. Unit Flags (secretary verification queue, ticks, spelling checks)
create table if not exists public.unit_flags (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id) on delete cascade,
  flag_type flag_type_enum not null,
  severity flag_severity_enum not null default 'INFO',
  title_mr text not null,
  title_en text not null,
  note_text text not null,
  raw_remark text,
  is_resolved boolean not null default false,
  resolved_by uuid references auth.users(id) on delete set null,
  resolved_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (unit_id, flag_type, note_text)
);

-- 9. Passbook Snapshots & Adjustments
create table if not exists public.passbook_snapshots (
  id uuid primary key default gen_random_uuid(),
  snapshot_date date not null,
  label_mr text not null,
  label_en text not null,
  total_inflow numeric(12,2) not null,
  source_cell text,
  notes text,
  source_batch_id uuid references public.import_batches(id) on delete set null,
  idempotency_key text unique,
  created_at timestamptz not null default now()
);

create table if not exists public.passbook_adjustments (
  id uuid primary key default gen_random_uuid(),
  snapshot_id uuid references public.passbook_snapshots(id) on delete cascade,
  adjustment_type adjustment_type_enum not null,
  amount numeric(12,2) not null,
  description text not null,
  txn_date date not null default current_date,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 10. Immutable Audit Logs
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  actor_email text,
  table_name text not null,
  record_id text not null,
  action text not null check (action in ('INSERT', 'UPDATE', 'DELETE', 'IMPORT', 'VERIFY')),
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created on public.audit_logs(created_at desc);
create index if not exists idx_audit_logs_table on public.audit_logs(table_name, record_id);

-- Generic updated_at helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Generic audit logger trigger
create or replace function public.log_audit_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_email text := coalesce(auth.jwt() ->> 'email', 'system');
  v_rec_id text;
begin
  if (tg_op = 'INSERT') then
    v_rec_id := coalesce((to_jsonb(new) ->> 'id'), 'unknown');
    insert into public.audit_logs(actor_id, actor_email, table_name, record_id, action, old_data, new_data)
    values (v_actor, v_email, tg_table_name, v_rec_id, 'INSERT', null, to_jsonb(new));
    return new;
  elsif (tg_op = 'UPDATE') then
    v_rec_id := coalesce((to_jsonb(new) ->> 'id'), 'unknown');
    insert into public.audit_logs(actor_id, actor_email, table_name, record_id, action, old_data, new_data)
    values (v_actor, v_email, tg_table_name, v_rec_id, 'UPDATE', to_jsonb(old), to_jsonb(new));
    return new;
  elsif (tg_op = 'DELETE') then
    v_rec_id := coalesce((to_jsonb(old) ->> 'id'), 'unknown');
    insert into public.audit_logs(actor_id, actor_email, table_name, record_id, action, old_data, new_data)
    values (v_actor, v_email, tg_table_name, v_rec_id, 'DELETE', to_jsonb(old), null);
    return old;
  end if;
  return null;
end;
$$;

-- Apply updated_at triggers
drop trigger if exists trg_units_updated_at on public.units;
create trigger trg_units_updated_at before update on public.units for each row execute function public.set_updated_at();

drop trigger if exists trg_owners_updated_at on public.owners;
create trigger trg_owners_updated_at before update on public.owners for each row execute function public.set_updated_at();

drop trigger if exists trg_unit_charges_updated_at on public.unit_charges;
create trigger trg_unit_charges_updated_at before update on public.unit_charges for each row execute function public.set_updated_at();

drop trigger if exists trg_payments_updated_at on public.payments;
create trigger trg_payments_updated_at before update on public.payments for each row execute function public.set_updated_at();

-- Apply immutable audit triggers on sensitive tables
drop trigger if exists trg_audit_units on public.units;
create trigger trg_audit_units after insert or update or delete on public.units for each row execute function public.log_audit_event();

drop trigger if exists trg_audit_payments on public.payments;
create trigger trg_audit_payments after insert or update or delete on public.payments for each row execute function public.log_audit_event();

drop trigger if exists trg_audit_unit_flags on public.unit_flags;
create trigger trg_audit_unit_flags after insert or update or delete on public.unit_flags for each row execute function public.log_audit_event();

drop trigger if exists trg_audit_unit_charges on public.unit_charges;
create trigger trg_audit_unit_charges after insert or update or delete on public.unit_charges for each row execute function public.log_audit_event();

-- ============================================================================
-- Phase-2 AppSociety Parity Tables
-- ============================================================================

create table if not exists public.vendors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  contact_person text,
  phone text,
  email text,
  gst_no text,
  address text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  asset_code text not null unique,
  name_mr text not null,
  name_en text not null,
  category text not null,
  location text not null,
  quantity integer not null default 1 check (quantity >= 0),
  unit_measure text not null default 'Nos',
  condition text not null default 'GOOD' check (condition in ('EXCELLENT', 'GOOD', 'FAIR', 'REPAIR_NEEDED', 'RETIRED')),
  purchase_date date,
  purchase_cost numeric(12,2) not null default 0,
  useful_life_years integer default 10,
  amc_vendor_id uuid references public.vendors(id) on delete set null,
  amc_renewal_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.inventory_items(id) on delete cascade,
  movement_type text not null check (movement_type in ('STOCK_IN', 'STOCK_OUT', 'MAINTENANCE', 'ADJUSTMENT')),
  quantity_delta integer not null,
  remarks text,
  performed_by uuid references auth.users(id) on delete set null,
  movement_date date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  title_mr text not null,
  title_en text not null,
  category text not null check (category in ('AGM_MINUTES', 'AUDIT_REPORT', 'EXCEL_ARCHIVE', 'BYLAWS', 'BANK_PASSBOOK', 'AMC_CONTRACT', 'OTHER')),
  storage_path text not null,
  file_name text not null,
  file_size_bytes bigint,
  mime_type text,
  document_date date,
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.notices (
  id uuid primary key default gen_random_uuid(),
  title_mr text not null,
  title_en text,
  body_mr text not null,
  body_en text,
  priority text not null default 'NORMAL' check (priority in ('URGENT', 'IMPORTANT', 'NORMAL')),
  published_at timestamptz not null default now(),
  expires_at timestamptz,
  is_pinned boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  meeting_type text not null check (meeting_type in ('AGM', 'SGM', 'COMMITTEE', 'EMERGENCY')),
  title_mr text not null,
  title_en text,
  meeting_date timestamptz not null,
  venue text not null default 'Society Office, Vakratund Plaza',
  agenda text,
  resolutions_summary text,
  attendance_count integer,
  minutes_document_id uuid references public.documents(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
