-- ============================================================================
-- Vakratund Plaza CHS — Secretary Command Center
-- Migration 003: Row Level Security (RLS) & Helper Functions
-- ============================================================================

-- Helper functions returning caller role & linked unit without infinite recursion
create or replace function public.current_user_role()
returns app_role
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'MEMBER'::app_role);
$$;

create or replace function public.current_user_unit_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select linked_unit_id from public.profiles where id = auth.uid();
$$;

create or replace function public.is_committee()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_user_role() in ('SECRETARY', 'CHAIRMAN', 'TREASURER');
$$;

create or replace function public.is_secretary()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_user_role() = 'SECRETARY';
$$;

-- Enable RLS on ALL tables (locked by default)
alter table public.profiles enable row level security;
alter table public.units enable row level security;
alter table public.owners enable row level security;
alter table public.unit_owners enable row level security;
alter table public.billing_periods enable row level security;
alter table public.unit_charges enable row level security;
alter table public.payments enable row level security;
alter table public.unit_flags enable row level security;
alter table public.passbook_snapshots enable row level security;
alter table public.passbook_adjustments enable row level security;
alter table public.import_batches enable row level security;
alter table public.audit_logs enable row level security;
alter table public.vendors enable row level security;
alter table public.inventory_items enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.documents enable row level security;
alter table public.notices enable row level security;
alter table public.meetings enable row level security;

-- profiles
create policy "profiles_select_self_or_committee" on public.profiles
  for select using (id = auth.uid() or public.is_committee());
create policy "profiles_update_self_lang" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles_secretary_all" on public.profiles
  for all using (public.is_secretary()) with check (public.is_secretary());

-- units: committee reads all; member reads strictly their linked_unit_id
create policy "units_select_committee_or_own" on public.units
  for select using (public.is_committee() or id = public.current_user_unit_id());
create policy "units_secretary_write" on public.units
  for all using (public.is_secretary()) with check (public.is_secretary());

-- billing_periods: readable by any authenticated user
create policy "billing_periods_select_auth" on public.billing_periods
  for select using (auth.role() = 'authenticated');
create policy "billing_periods_secretary_write" on public.billing_periods
  for all using (public.is_secretary()) with check (public.is_secretary());

-- owners & unit_owners
create policy "owners_select_committee" on public.owners
  for select using (
    public.is_committee()
    or exists (
      select 1 from public.unit_owners uo
      where uo.owner_id = owners.id and uo.unit_id = public.current_user_unit_id()
    )
  );
create policy "owners_secretary_write" on public.owners
  for all using (public.is_secretary()) with check (public.is_secretary());

create policy "unit_owners_select_committee_or_own" on public.unit_owners
  for select using (public.is_committee() or unit_id = public.current_user_unit_id());
create policy "unit_owners_secretary_write" on public.unit_owners
  for all using (public.is_secretary()) with check (public.is_secretary());

-- unit_charges
create policy "unit_charges_select_committee_or_own" on public.unit_charges
  for select using (public.is_committee() or unit_id = public.current_user_unit_id());
create policy "unit_charges_secretary_write" on public.unit_charges
  for all using (public.is_secretary()) with check (public.is_secretary());

-- payments: Secretary full write; Chairman/Treasurer read + verify; Member read own
create policy "payments_select_committee_or_own" on public.payments
  for select using (public.is_committee() or unit_id = public.current_user_unit_id());
create policy "payments_secretary_insert_delete" on public.payments
  for insert with check (public.is_secretary());
create policy "payments_committee_verify_update" on public.payments
  for update using (public.is_committee()) with check (public.is_committee());
create policy "payments_secretary_delete" on public.payments
  for delete using (public.is_secretary());

-- unit_flags: Secretary full; Chairman/Treasurer read + update (resolve/verify)
create policy "unit_flags_select_committee_or_own" on public.unit_flags
  for select using (public.is_committee() or unit_id = public.current_user_unit_id());
create policy "unit_flags_secretary_insert" on public.unit_flags
  for insert with check (public.is_secretary());
create policy "unit_flags_committee_update" on public.unit_flags
  for update using (public.is_committee()) with check (public.is_committee());
create policy "unit_flags_secretary_delete" on public.unit_flags
  for delete using (public.is_secretary());

-- passbook & import_batches & audit_logs (committee read; secretary write)
create policy "passbook_snapshots_select" on public.passbook_snapshots
  for select using (public.is_committee());
create policy "passbook_snapshots_write" on public.passbook_snapshots
  for all using (public.is_secretary()) with check (public.is_secretary());

create policy "passbook_adjustments_select" on public.passbook_adjustments
  for select using (public.is_committee());
create policy "passbook_adjustments_write" on public.passbook_adjustments
  for all using (public.is_secretary()) with check (public.is_secretary());

create policy "import_batches_select" on public.import_batches
  for select using (public.is_committee());
create policy "import_batches_write" on public.import_batches
  for all using (public.is_secretary()) with check (public.is_secretary());

create policy "audit_logs_select_committee" on public.audit_logs
  for select using (public.is_committee());
-- Audit logs are append-only via security definer trigger; no direct update/delete policies!

-- Inventory & Vendors (committee read; secretary write)
create policy "vendors_select" on public.vendors for select using (public.is_committee());
create policy "vendors_write" on public.vendors for all using (public.is_secretary()) with check (public.is_secretary());

create policy "inventory_items_select" on public.inventory_items for select using (public.is_committee());
create policy "inventory_items_write" on public.inventory_items for all using (public.is_secretary()) with check (public.is_secretary());

create policy "inventory_movements_select" on public.inventory_movements for select using (public.is_committee());
create policy "inventory_movements_write" on public.inventory_movements for all using (public.is_secretary()) with check (public.is_secretary());

-- Documents, Notices, Meetings (authenticated members can read notices/meetings/docs; secretary writes)
create policy "documents_select_auth" on public.documents for select using (auth.role() = 'authenticated');
create policy "documents_write_secretary" on public.documents for all using (public.is_secretary()) with check (public.is_secretary());

create policy "notices_select_auth" on public.notices for select using (auth.role() = 'authenticated');
create policy "notices_write_secretary" on public.notices for all using (public.is_secretary()) with check (public.is_secretary());

create policy "meetings_select_auth" on public.meetings for select using (auth.role() = 'authenticated');
create policy "meetings_write_secretary" on public.meetings for all using (public.is_secretary()) with check (public.is_secretary());

-- Views run with caller permissions so RLS flows through automatically (PostgreSQL 15+)
alter view public.v_unit_arrears_matrix set (security_invoker = true);
alter view public.v_owner_exposure set (security_invoker = true);
alter view public.v_section_totals set (security_invoker = true);
alter view public.v_zero_paid_summary set (security_invoker = true);

-- Storage bucket for society documents (AGM minutes, audit PDFs, Excel archives)
insert into storage.buckets (id, name, public)
values ('society-documents', 'society-documents', false)
on conflict (id) do nothing;

create policy "society_docs_read_auth" on storage.objects
  for select using (bucket_id = 'society-documents' and auth.role() = 'authenticated');
create policy "society_docs_write_secretary" on storage.objects
  for insert with check (bucket_id = 'society-documents' and public.is_secretary());
create policy "society_docs_delete_secretary" on storage.objects
  for delete using (bucket_id = 'society-documents' and public.is_secretary());
