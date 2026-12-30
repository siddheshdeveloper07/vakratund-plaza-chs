-- ============================================================================
-- Vakratund Plaza CHS — Secretary Command Center
-- Migration 002: Authoritative SQL Views (Single Source of Truth)
-- ============================================================================

-- 1. Per-Unit Arrears & Credit Matrix (combining जुनी यादी + Sheet1 + live payments)
create or replace view public.v_unit_arrears_matrix as
with charge_pivot as (
  select
    uc.unit_id,
    -- Demand per FY
    sum(case when bp.code = 'FY22-23' then uc.demand_amount else 0 end) as demand_fy22_23,
    sum(case when bp.code = 'FY23-24' then uc.demand_amount else 0 end) as demand_fy23_24,
    sum(case when bp.code = 'FY24-25' then uc.demand_amount else 0 end) as demand_fy24_25,
    sum(case when bp.code = 'FY25-26' then uc.demand_amount else 0 end) as demand_fy25_26,
    sum(case when bp.code = 'H1_26_27' then uc.demand_amount else 0 end) as demand_h1_26_27,
    -- Arrears reported per FY (from जुनी यादी)
    sum(case when bp.code = 'FY22-23' then uc.arrears_reported else 0 end) as arrears_fy22_23,
    sum(case when bp.code = 'FY23-24' then uc.arrears_reported else 0 end) as arrears_fy23_24,
    sum(case when bp.code = 'FY24-25' then uc.arrears_reported else 0 end) as arrears_fy24_25,
    sum(case when bp.code = 'FY25-26' then uc.arrears_reported else 0 end) as arrears_fy25_26,
    -- Paid / Credit reported per FY (from Sheet1)
    sum(case when bp.code = 'FY22-23' then uc.paid_reported else 0 end) as paid_fy22_23,
    sum(case when bp.code = 'FY23-24' then uc.paid_reported else 0 end) as paid_fy23_24,
    sum(case when bp.code = 'FY24-25' then uc.paid_reported else 0 end) as paid_fy24_25,
    sum(case when bp.code = 'FY25-26' then uc.paid_reported else 0 end) as paid_fy25_26,
    -- Current year paid (Col I of जुनी यादी)
    sum(case when bp.code = 'H1_26_27' then uc.current_year_paid else 0 end) as current_year_paid_import,
    -- Rollups
    sum(case when bp.code in ('FY22-23','FY23-24','FY24-25','FY25-26') then uc.demand_amount else 0 end) as billed_fy22_26,
    sum(case when bp.code in ('FY22-23','FY23-24','FY24-25','FY25-26') then uc.arrears_reported else 0 end) as arrears_fy22_26,
    sum(case when bp.code in ('FY22-23','FY23-24','FY24-25','FY25-26') then uc.paid_reported else 0 end) as paid_fy22_26,
    sum(uc.demand_amount) as gross_billed
  from public.unit_charges uc
  join public.billing_periods bp on bp.id = uc.billing_period_id
  group by uc.unit_id
),
live_payments as (
  select
    p.unit_id,
    coalesce(sum(p.amount), 0) as live_paid_total
  from public.payments p
  where p.is_opening_import = false
  group by p.unit_id
),
unit_flag_summary as (
  select
    uf.unit_id,
    count(*) filter (where not uf.is_resolved and uf.flag_type in ('CLAIMED_PAID','FOLLOW_UP','SPELLING_REVIEW','DISPUTE')) as open_action_flags,
    bool_or(uf.flag_type = 'CLAIMED_PAID' and not uf.is_resolved) as has_claimed_paid,
    bool_or(uf.flag_type = 'FOLLOW_UP' and not uf.is_resolved) as has_follow_up,
    bool_or(uf.flag_type = 'SPELLING_REVIEW' and not uf.is_resolved) as has_spelling_review,
    bool_or(uf.flag_type = 'VERIFIED_TICK') as has_verified_tick,
    array_agg(uf.flag_type order by uf.severity, uf.created_at) as flag_types
  from public.unit_flags uf
  group by uf.unit_id
)
select
  u.id as unit_id,
  u.unit_code_norm,
  u.unit_label_mr,
  u.unit_type,
  u.section_code,
  u.floor_label,
  u.sort_order,
  u.primary_owner_display_mr,
  u.primary_owner_norm,
  u.raw_remark,
  coalesce(cp.demand_fy22_23, 0) as demand_fy22_23,
  coalesce(cp.demand_fy23_24, 0) as demand_fy23_24,
  coalesce(cp.demand_fy24_25, 0) as demand_fy24_25,
  coalesce(cp.demand_fy25_26, 0) as demand_fy25_26,
  coalesce(cp.demand_h1_26_27, 0) as demand_h1_26_27,
  coalesce(cp.arrears_fy22_23, 0) as arrears_fy22_23,
  coalesce(cp.arrears_fy23_24, 0) as arrears_fy23_24,
  coalesce(cp.arrears_fy24_25, 0) as arrears_fy24_25,
  coalesce(cp.arrears_fy25_26, 0) as arrears_fy25_26,
  coalesce(cp.paid_fy22_23, 0) as paid_fy22_23,
  coalesce(cp.paid_fy23_24, 0) as paid_fy23_24,
  coalesce(cp.paid_fy24_25, 0) as paid_fy24_25,
  coalesce(cp.paid_fy25_26, 0) as paid_fy25_26,
  coalesce(cp.billed_fy22_26, 0) as billed_fy22_26,
  coalesce(cp.arrears_fy22_26, 0) as arrears_fy22_26,
  coalesce(cp.paid_fy22_26, 0) as paid_fy22_26,
  coalesce(cp.current_year_paid_import, 0) as current_year_paid_import,
  coalesce(lp.live_paid_total, 0) as live_paid_total,
  coalesce(cp.current_year_paid_import, 0) + coalesce(lp.live_paid_total, 0) as current_year_paid,
  coalesce(cp.gross_billed, 0) as gross_billed,
  coalesce(cp.paid_fy22_26, 0) + coalesce(cp.current_year_paid_import, 0) + coalesce(lp.live_paid_total, 0) as total_paid,
  (coalesce(cp.arrears_fy22_26, 0) + coalesce(cp.demand_h1_26_27, 0)) - (coalesce(cp.current_year_paid_import, 0) + coalesce(lp.live_paid_total, 0)) as net_balance,
  (coalesce(cp.paid_fy22_26, 0) = 0) as zero_paid_fy22_26,
  ((coalesce(cp.paid_fy22_26, 0) + coalesce(cp.current_year_paid_import, 0) + coalesce(lp.live_paid_total, 0)) = 0) as zero_paid_ever,
  case
    when ((coalesce(cp.arrears_fy22_26, 0) + coalesce(cp.demand_h1_26_27, 0)) - (coalesce(cp.current_year_paid_import, 0) + coalesce(lp.live_paid_total, 0))) < 0 then 'ADVANCE'
    when ((coalesce(cp.arrears_fy22_26, 0) + coalesce(cp.demand_h1_26_27, 0)) - (coalesce(cp.current_year_paid_import, 0) + coalesce(lp.live_paid_total, 0))) = 0 then 'CLEAR'
    when coalesce(cp.paid_fy22_26, 0) = 0 then 'ZERO_PAID'
    else 'PENDING'
  end as status,
  coalesce(ufs.open_action_flags, 0) as open_action_flags,
  coalesce(ufs.has_claimed_paid, false) as has_claimed_paid,
  coalesce(ufs.has_follow_up, false) as has_follow_up,
  coalesce(ufs.has_spelling_review, false) as has_spelling_review,
  coalesce(ufs.has_verified_tick, false) as has_verified_tick,
  coalesce(ufs.flag_types, '{}'::flag_type_enum[]) as flag_types
from public.units u
left join charge_pivot cp on cp.unit_id = u.id
left join live_payments lp on lp.unit_id = u.id
left join unit_flag_summary ufs on ufs.unit_id = u.id
where u.is_active = true
order by u.sort_order;

-- 2. Owner-Wise Consolidated Exposure (rolls up Flats + Shops per exact primary owner string)
create or replace view public.v_owner_exposure as
select
  m.primary_owner_norm,
  min(m.primary_owner_display_mr) as owner_display_mr,
  count(*)::int as unit_count,
  count(*) filter (where m.unit_type = 'FLAT')::int as flat_count,
  count(*) filter (where m.unit_type = 'SHOP')::int as shop_count,
  count(*) filter (where m.zero_paid_fy22_26)::int as zero_paid_unit_count,
  array_agg(m.unit_label_mr order by m.sort_order) as unit_labels_mr,
  array_agg(m.unit_code_norm order by m.sort_order) as unit_codes_norm,
  sum(m.gross_billed) as total_billed,
  sum(m.total_paid) as total_paid,
  sum(m.arrears_fy22_26) as total_arrears_fy22_26,
  sum(m.current_year_paid) as total_current_year_paid,
  sum(m.net_balance) as net_balance
from public.v_unit_arrears_matrix m
group by m.primary_owner_norm
order by net_balance desc, unit_count desc;

-- 3. Section Totals (Flats, Shops 01-34, Shops 35-52, and Grand Total)
create or replace view public.v_section_totals as
select
  m.section_code::text as section_key,
  count(*)::int as unit_count,
  sum(m.billed_fy22_26) as billed_fy22_26,
  sum(m.demand_h1_26_27) as billed_h1_26_27,
  sum(m.gross_billed) as gross_billed,
  sum(m.arrears_fy22_23) as arrears_fy22_23,
  sum(m.arrears_fy23_24) as arrears_fy23_24,
  sum(m.arrears_fy24_25) as arrears_fy24_25,
  sum(m.arrears_fy25_26) as arrears_fy25_26,
  sum(m.arrears_fy22_26) as arrears_fy22_26,
  sum(m.paid_fy22_26) as paid_fy22_26,
  sum(m.current_year_paid) as current_year_paid,
  sum(m.total_paid) as total_paid,
  sum(m.net_balance) as net_balance,
  count(*) filter (where m.net_balance > 0)::int as pending_count,
  count(*) filter (where m.net_balance = 0)::int as clear_count,
  count(*) filter (where m.net_balance < 0)::int as advance_count,
  count(*) filter (where m.zero_paid_fy22_26)::int as zero_paid_count
from public.v_unit_arrears_matrix m
group by m.section_code
union all
select
  'GRAND_TOTAL' as section_key,
  count(*)::int as unit_count,
  sum(m.billed_fy22_26) as billed_fy22_26,
  sum(m.demand_h1_26_27) as billed_h1_26_27,
  sum(m.gross_billed) as gross_billed,
  sum(m.arrears_fy22_23) as arrears_fy22_23,
  sum(m.arrears_fy23_24) as arrears_fy23_24,
  sum(m.arrears_fy24_25) as arrears_fy24_25,
  sum(m.arrears_fy25_26) as arrears_fy25_26,
  sum(m.arrears_fy22_26) as arrears_fy22_26,
  sum(m.paid_fy22_26) as paid_fy22_26,
  sum(m.current_year_paid) as current_year_paid,
  sum(m.total_paid) as total_paid,
  sum(m.net_balance) as net_balance,
  count(*) filter (where m.net_balance > 0)::int as pending_count,
  count(*) filter (where m.net_balance = 0)::int as clear_count,
  count(*) filter (where m.net_balance < 0)::int as advance_count,
  count(*) filter (where m.zero_paid_fy22_26)::int as zero_paid_count
from public.v_unit_arrears_matrix m;

-- 4. Zero-Paid Exposure Summary
create or replace view public.v_zero_paid_summary as
select
  count(*) filter (where zero_paid_fy22_26)::int as zero_paid_fy22_26_units,
  count(*) filter (where zero_paid_fy22_26 and unit_type = 'FLAT')::int as zero_paid_flats,
  count(*) filter (where zero_paid_fy22_26 and unit_type = 'SHOP')::int as zero_paid_shops,
  count(*) filter (where zero_paid_ever)::int as zero_paid_ever_units,
  coalesce(sum(net_balance) filter (where zero_paid_ever), 0) as zero_paid_ever_exposure,
  count(*) filter (where zero_paid_fy22_26 and not zero_paid_ever)::int as zero_paid_fy22_26_paid_curr_units,
  coalesce(sum(net_balance) filter (where zero_paid_fy22_26 and not zero_paid_ever), 0) as zero_paid_fy22_26_paid_curr_exposure,
  coalesce(sum(net_balance) filter (where zero_paid_fy22_26), 0) as combined_zero_paid_exposure,
  coalesce(sum(net_balance), 0) as total_net_outstanding
from public.v_unit_arrears_matrix;
