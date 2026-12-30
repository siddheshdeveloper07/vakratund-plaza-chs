import dotenv from "dotenv";
import fs from "fs";
import path from "path";

// Next.js stores local secrets in .env.local (fallback to .env if absent)
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config();
import { createClient } from "@supabase/supabase-js";
import {
  buildSocietyDataset,
  parseExcelFiles,
  resolveExcelPaths,
  STANDARD_DEMAND,
} from "../src/lib/excel-parser";
import { BILLING_PERIODS } from "../src/lib/i18n";

const isDryRun = process.argv.includes("--dry-run");

async function main() {
  console.log("=========================================================");
  console.log("Vakratund Plaza CHS — Authoritative Excel Seed & Reconcile");
  console.log(`Mode: ${isDryRun ? "DRY RUN (no DB writes)" : "LIVE SUPABASE UPSERT"}`);
  console.log("=========================================================\n");

  const { outstandingPath, creditPath } = resolveExcelPaths(process.cwd());
  console.log(`Outstanding sheet source : ${path.basename(outstandingPath)} -> [जुनी यादी]`);
  console.log(`Credit history source    : ${path.basename(creditPath)} -> [Sheet1]`);
  console.log(`Strictly ignored sheet   : [थकबाकीची यादी (संपूर्ण)]\n`);

  const bundle = await parseExcelFiles(outstandingPath, creditPath);
  const dataset = buildSocietyDataset(bundle, "EXCEL_LOCAL");

  let anyFailed = false;
  console.log("RECONCILIATION ASSERTIONS:");
  console.log("---------------------------------------------------------");
  for (const check of dataset.reconciliationChecks) {
    const icon = check.passed ? "✅ PASS" : "❌ FAIL";
    console.log(`${icon} | ${check.name.padEnd(42)} | expected: ${check.expected} | actual: ${check.actual}`);
    if (!check.passed) anyFailed = true;
  }
  console.log("---------------------------------------------------------");

  if (dataset.warnings.length > 0) {
    console.log(`\nDATA REVIEW WARNINGS (${dataset.warnings.length}):`);
    for (const w of dataset.warnings) {
      console.log(`  ⚠️  ${w}`);
    }
  }

  // Log top 5 multi-unit owner rollups
  console.log("\nTOP 5 MULTI-UNIT OWNERS (Rollup Verification):");
  for (const o of dataset.owners.slice(0, 5)) {
    console.log(
      `  • ${o.owner_display_mr} — ${o.unit_count} units (${o.flat_count}F/${o.shop_count}S) — Net Due: ₹${o.net_balance.toLocaleString("en-IN")}`
    );
  }

  // Always check zero-paid units detail
  const zeroPaidCodes = dataset.units.filter((u) => u.zero_paid_fy22_26).map((u) => u.unit_label_mr);
  console.log(`\nZERO-PAID FY22–26 UNITS (${zeroPaidCodes.length}):`);
  console.log(`  ${zeroPaidCodes.join(", ")}`);

  if (anyFailed) {
    console.error("\n❌ RECONCILIATION FAILED — aborting seed. Exit code 1.");
    process.exit(1);
  }

  console.log("\n✅ ALL RECONCILIATION ASSERTIONS PASSED (₹11,66,600 / 83 units exact).");

  if (isDryRun) {
    const outJsonPath = path.join(process.cwd(), "scripts", "seed-dry-run.json");
    fs.writeFileSync(outJsonPath, JSON.stringify(dataset, null, 2), "utf8");
    console.log(`\nDry-run JSON written to: ${outJsonPath} (gitignored for member privacy).`);
    return;
  }

  // LIVE SUPABASE UPSERT
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    const missing = [
      !url ? "NEXT_PUBLIC_SUPABASE_URL" : null,
      !serviceKey ? "SUPABASE_SERVICE_ROLE_KEY" : null,
    ].filter(Boolean);
    console.error(
      `\n❌ Missing in .env.local: ${missing.join(", ")}\n` +
        "   Paste the missing key(s) into .env.local and save (Cmd+S), or run `npm run seed:dry` to verify without DB."
    );
    process.exit(1);
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Import batch record (idempotent)
  const batchKey = "initial-2026-09-30-juni-yadi";
  const { data: batchRow, error: batchErr } = await supabase
    .from("import_batches")
    .upsert(
      {
        batch_key: batchKey,
        outstanding_filename: path.basename(outstandingPath),
        credit_filename: path.basename(creditPath),
        units_count: dataset.units.length,
        reconciliation_json: dataset.reconciliationChecks,
        status: "COMMITTED",
        notes: "Authoritative import from जुनी यादी + Sheet1 (strictly ignoring थकबाकीची यादी (संपूर्ण)).",
      },
      { onConflict: "batch_key" }
    )
    .select("id")
    .single();

  if (batchErr) throw batchErr;
  const batchId = batchRow.id as string;

  // 2. Billing Periods
  const { error: bpErr } = await supabase
    .from("billing_periods")
    .upsert(
      BILLING_PERIODS.map((p) => ({
        code: p.code,
        label_mr: p.label_mr,
        label_en: p.label_en,
        short_label: p.short_label,
        start_date: p.start_date,
        end_date: p.end_date,
        months_count: p.months_count,
        monthly_rate: p.monthly_rate,
        standard_demand: p.standard_demand,
        is_current_period: p.is_current_period,
        sort_order: p.sort_order,
      })),
      { onConflict: "code" }
    );
  if (bpErr) throw bpErr;

  const { data: bpRows, error: bpFetchErr } = await supabase.from("billing_periods").select("id, code");
  if (bpFetchErr) throw bpFetchErr;
  const bpMap = new Map<string, string>(bpRows.map((r) => [r.code as string, r.id as string]));

  // 3. Units
  const unitPayloads = dataset.units.map((u) => ({
    unit_code_norm: u.unit_code_norm,
    unit_label_mr: u.unit_label_mr,
    unit_type: u.unit_type,
    section_code: u.section_code,
    floor_label: u.floor_label,
    sort_order: u.sort_order,
    primary_owner_display_mr: u.primary_owner_display_mr,
    primary_owner_norm: u.primary_owner_norm,
    raw_remark: u.raw_remark,
    is_active: true,
  }));
  const { error: unitErr } = await supabase
    .from("units")
    .upsert(unitPayloads, { onConflict: "unit_code_norm" });
  if (unitErr) throw unitErr;

  const { data: dbUnits, error: dbUnitsErr } = await supabase
    .from("units")
    .select("id, unit_code_norm");
  if (dbUnitsErr) throw dbUnitsErr;
  const unitIdMap = new Map<string, string>(dbUnits.map((r) => [r.unit_code_norm as string, r.id as string]));

  // 4. Owners & Unit Owners
  const uniqueOwnersMap = new Map<string, string>();
  for (const u of dataset.units) {
    for (const o of u.owners) {
      if (!uniqueOwnersMap.has(o.name_norm)) {
        uniqueOwnersMap.set(o.name_norm, o.name_mr);
      }
    }
  }
  const ownerPayloads = Array.from(uniqueOwnersMap.entries()).map(([norm, mr]) => ({
    full_name_norm: norm,
    full_name_mr: mr,
  }));
  const { error: ownerErr } = await supabase
    .from("owners")
    .upsert(ownerPayloads, { onConflict: "full_name_norm" });
  if (ownerErr) throw ownerErr;

  const { data: dbOwners, error: dbOwnersErr } = await supabase
    .from("owners")
    .select("id, full_name_norm");
  if (dbOwnersErr) throw dbOwnersErr;
  const ownerIdMap = new Map<string, string>(dbOwners.map((r) => [r.full_name_norm as string, r.id as string]));

  const unitOwnerPayloads = [];
  for (const u of dataset.units) {
    const unitId = unitIdMap.get(u.unit_code_norm);
    if (!unitId) continue;
    for (const o of u.owners) {
      const ownerId = ownerIdMap.get(o.name_norm);
      if (!ownerId) continue;
      unitOwnerPayloads.push({
        unit_id: unitId,
        owner_id: ownerId,
        role: o.role,
        raw_source_name: u.primary_owner_display_mr,
        is_active: true,
      });
    }
  }
  const { error: uoErr } = await supabase
    .from("unit_owners")
    .upsert(unitOwnerPayloads, { onConflict: "unit_id,owner_id,role" });
  if (uoErr) throw uoErr;

  // 5. Unit Charges (83 × 5 = 415 rows)
  const chargePayloads = [];
  for (const u of dataset.units) {
    const unitId = unitIdMap.get(u.unit_code_norm)!;
    chargePayloads.push(
      {
        unit_id: unitId,
        billing_period_id: bpMap.get("FY22-23")!,
        demand_amount: STANDARD_DEMAND.fy22_23,
        arrears_reported: u.arrears_fy22_23,
        paid_reported: u.paid_fy22_23,
        current_year_paid: 0,
        source_batch_id: batchId,
      },
      {
        unit_id: unitId,
        billing_period_id: bpMap.get("FY23-24")!,
        demand_amount: STANDARD_DEMAND.fy23_24,
        arrears_reported: u.arrears_fy23_24,
        paid_reported: u.paid_fy23_24,
        current_year_paid: 0,
        source_batch_id: batchId,
      },
      {
        unit_id: unitId,
        billing_period_id: bpMap.get("FY24-25")!,
        demand_amount: STANDARD_DEMAND.fy24_25,
        arrears_reported: u.arrears_fy24_25,
        paid_reported: u.paid_fy24_25,
        current_year_paid: 0,
        source_batch_id: batchId,
      },
      {
        unit_id: unitId,
        billing_period_id: bpMap.get("FY25-26")!,
        demand_amount: STANDARD_DEMAND.fy25_26,
        arrears_reported: u.arrears_fy25_26,
        paid_reported: u.paid_fy25_26,
        current_year_paid: 0,
        source_batch_id: batchId,
      },
      {
        unit_id: unitId,
        billing_period_id: bpMap.get("H1_26_27")!,
        demand_amount: STANDARD_DEMAND.h1_26_27,
        arrears_reported: 0,
        paid_reported: 0,
        current_year_paid: u.current_year_paid_import,
        source_batch_id: batchId,
      }
    );
  }
  const { error: chargeErr } = await supabase
    .from("unit_charges")
    .upsert(chargePayloads, { onConflict: "unit_id,billing_period_id" });
  if (chargeErr) throw chargeErr;

  // 6. Opening Payments (idempotent via idempotency_key)
  const paymentPayloads = dataset.payments.map((p) => ({
    unit_id: unitIdMap.get(p.unit_code_norm)!,
    billing_period_id: p.billing_period_code ? bpMap.get(p.billing_period_code) ?? null : null,
    amount: p.amount,
    payment_date: p.payment_date,
    mode: p.mode,
    receipt_no: p.receipt_no,
    remarks: p.remarks,
    is_opening_import: true,
    is_advance: p.is_advance,
    source_batch_id: batchId,
    idempotency_key: p.id,
  }));
  const { error: payErr } = await supabase
    .from("payments")
    .upsert(paymentPayloads, { onConflict: "idempotency_key" });
  if (payErr) throw payErr;

  // 7. Unit Flags (verification queue, ticks, spelling review)
  const flagPayloads = dataset.flags.map((f) => ({
    unit_id: unitIdMap.get(f.unit_code_norm)!,
    flag_type: f.flag_type,
    severity: f.severity,
    title_mr: f.title_mr,
    title_en: f.title_en,
    note_text: f.note_text,
    raw_remark: f.raw_remark,
    is_resolved: f.is_resolved,
  }));
  const { error: flagErr } = await supabase
    .from("unit_flags")
    .upsert(flagPayloads, { onConflict: "unit_id,flag_type,note_text" });
  if (flagErr) throw flagErr;

  // 8. Passbook Snapshot
  const { error: pbErr } = await supabase
    .from("passbook_snapshots")
    .upsert(
      {
        snapshot_date: dataset.passbook.snapshot_date,
        label_mr: dataset.passbook.label_mr,
        label_en: dataset.passbook.label_en,
        total_inflow: dataset.passbook.total_inflow,
        source_cell: dataset.passbook.source_cell,
        notes: dataset.passbook.notes,
        source_batch_id: batchId,
        idempotency_key: dataset.passbook.id,
      },
      { onConflict: "idempotency_key" }
    );
  if (pbErr) throw pbErr;

  console.log("\n✅ LIVE SUPABASE SEED COMPLETE!");
  console.log(`   Units upserted   : ${unitPayloads.length}`);
  console.log(`   Owners upserted  : ${ownerPayloads.length}`);
  console.log(`   Charges upserted : ${chargePayloads.length}`);
  console.log(`   Payments upserted: ${paymentPayloads.length}`);
  console.log(`   Flags upserted   : ${flagPayloads.length}`);
}

main().catch((err) => {
  console.error("\n❌ Seed failed:", err);
  process.exit(1);
});
