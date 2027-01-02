-- ============================================================================
-- Vakratund Plaza CHS — Secretary Command Center
-- Migration 004: Owner Contact & Address Details + Audit Trigger
-- ============================================================================

alter table public.owners
  add column if not exists alternate_phone text,
  add column if not exists whatsapp_number text,
  add column if not exists address_line1 text,
  add column if not exists address_line2 text,
  add column if not exists city text,
  add column if not exists state text,
  add column if not exists pincode text,
  add column if not exists is_resident boolean not null default false;

-- Validate 6-digit Indian pincode when provided
alter table public.owners
  drop constraint if exists owners_pincode_check;

alter table public.owners
  add constraint owners_pincode_check
  check (pincode is null or pincode = '' or pincode ~ '^[0-9]{6}$');

-- Partial index for fast phone lookup across owners
create index if not exists idx_owners_phone
  on public.owners(phone)
  where phone is not null and phone <> '';

-- Attach immutable audit log trigger for owner contact/address changes
drop trigger if exists trg_audit_owners on public.owners;
create trigger trg_audit_owners
  after insert or update or delete on public.owners
  for each row execute function public.log_audit_event();
