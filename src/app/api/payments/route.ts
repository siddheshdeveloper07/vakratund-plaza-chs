import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient, isSupabaseConfiguredServer } from "@/lib/supabase/server";
import { invalidateDatasetCache } from "@/lib/data-service";

const PaymentSchema = z.object({
  unit_code_norm: z.string().min(1).max(20),
  amount: z.number().positive().max(1000000),
  payment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  mode: z.enum(["UPI", "CASH", "BANK", "CHEQUE"]),
  billing_period_code: z.string().nullable().optional(),
  receipt_no: z.string().min(1).max(60),
  bank_ref: z.string().max(120).optional(),
  remarks: z.string().max(500).optional(),
  is_advance: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = PaymentSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payment input", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;

    if (!isSupabaseConfiguredServer()) {
      return NextResponse.json({
        persisted: false,
        payment: {
          id: `local-${Date.now()}`,
          ...input,
        },
      });
    }

    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: unitRow, error: uErr } = await supabase
      .from("units")
      .select("id")
      .eq("unit_code_norm", input.unit_code_norm)
      .single();
    if (uErr || !unitRow) {
      return NextResponse.json({ error: "Unit not found" }, { status: 404 });
    }

    let periodId: string | null = null;
    if (input.billing_period_code) {
      const { data: bpRow } = await supabase
        .from("billing_periods")
        .select("id")
        .eq("code", input.billing_period_code)
        .single();
      periodId = bpRow?.id ?? null;
    }

    const { data: inserted, error: insErr } = await supabase
      .from("payments")
      .insert({
        unit_id: unitRow.id,
        billing_period_id: periodId,
        amount: input.amount,
        payment_date: input.payment_date,
        mode: input.mode,
        receipt_no: input.receipt_no,
        bank_ref: input.bank_ref || null,
        remarks: input.remarks || null,
        is_opening_import: false,
        is_advance: Boolean(input.is_advance),
        created_by: user.id,
        idempotency_key: `live-${input.unit_code_norm}-${input.receipt_no}-${input.payment_date}`,
      })
      .select("id")
      .single();

    if (insErr) {
      return NextResponse.json({ error: insErr.message }, { status: 400 });
    }

    invalidateDatasetCache();

    return NextResponse.json({
      persisted: true,
      payment: {
        id: inserted.id,
        ...input,
      },
    });
  } catch (err) {
    console.error("POST /api/payments error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
