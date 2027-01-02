import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient, isSupabaseConfiguredServer } from "@/lib/supabase/server";
import { invalidateDatasetCache } from "@/lib/data-service";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null));

const OwnerContactSchema = z.object({
  owner_id: z.string().uuid().optional().nullable(),
  full_name_norm: z.string().trim().min(1).max(300),
  full_name_mr: z.string().trim().min(1).max(300),
  unit_code_norm: z.string().trim().max(40).optional().nullable(),
  phone: optionalText(20),
  alternate_phone: optionalText(20),
  whatsapp_number: optionalText(20),
  email: z
    .string()
    .trim()
    .max(160)
    .optional()
    .nullable()
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Invalid email address")
    .transform((v) => (v && v.length > 0 ? v : null)),
  whatsapp_opt_in: z.boolean().optional().default(true),
  address_line1: optionalText(250),
  address_line2: optionalText(250),
  city: optionalText(100),
  state: optionalText(100),
  pincode: z
    .string()
    .trim()
    .optional()
    .nullable()
    .refine((v) => !v || /^\d{6}$/.test(v), "Pincode must be 6 digits")
    .transform((v) => (v && v.length > 0 ? v : null)),
  is_resident: z.boolean().optional().default(false),
  notes: optionalText(1000),
});

export async function PATCH(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = OwnerContactSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid owner contact details",
          issues: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const input = parsed.data;

    const normalizedContact = {
      full_name_norm: input.full_name_norm,
      full_name_mr: input.full_name_mr,
      phone: input.phone,
      alternate_phone: input.alternate_phone,
      whatsapp_number: input.whatsapp_number,
      email: input.email,
      whatsapp_opt_in: input.whatsapp_opt_in,
      address_line1: input.address_line1,
      address_line2: input.address_line2,
      city: input.city,
      state: input.state,
      pincode: input.pincode,
      is_resident: input.is_resident,
      notes: input.notes,
    };

    if (!isSupabaseConfiguredServer()) {
      return NextResponse.json({
        persisted: false,
        contact: {
          owner_id: input.owner_id ?? null,
          ...normalizedContact,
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

    const updatePayload = {
      phone: input.phone,
      alternate_phone: input.alternate_phone,
      whatsapp_number: input.whatsapp_number,
      email: input.email,
      whatsapp_opt_in: input.whatsapp_opt_in,
      address_line1: input.address_line1,
      address_line2: input.address_line2,
      city: input.city,
      state: input.state,
      pincode: input.pincode,
      is_resident: input.is_resident,
      notes: input.notes,
    };

    const selectCols =
      "id, full_name_mr, full_name_norm, phone, alternate_phone, whatsapp_number, email, whatsapp_opt_in, address_line1, address_line2, city, state, pincode, is_resident, notes";

    let savedRow: Record<string, unknown> | null = null;
    let dbErr: { message: string; code?: string } | null = null;

    if (input.owner_id) {
      const { data, error } = await supabase
        .from("owners")
        .update(updatePayload)
        .eq("id", input.owner_id)
        .select(selectCols)
        .maybeSingle();
      savedRow = data as Record<string, unknown> | null;
      dbErr = error;
    } else {
      const { data, error } = await supabase
        .from("owners")
        .upsert(
          {
            full_name_norm: input.full_name_norm,
            full_name_mr: input.full_name_mr,
            ...updatePayload,
          },
          { onConflict: "full_name_norm" }
        )
        .select(selectCols)
        .maybeSingle();
      savedRow = data as Record<string, unknown> | null;
      dbErr = error;
    }

    if (dbErr) {
      if (dbErr.code === "42703") {
        return NextResponse.json(
          {
            error:
              "Database migration missing: please run supabase/migrations/004_owner_contacts.sql in Supabase SQL Editor first.",
          },
          { status: 503 }
        );
      }
      if (dbErr.code === "42501") {
        return NextResponse.json(
          { error: "Only the Secretary role can edit owner contact details." },
          { status: 403 }
        );
      }
      return NextResponse.json({ error: dbErr.message }, { status: 400 });
    }

    if (!savedRow) {
      return NextResponse.json(
        {
          error:
            "Owner record could not be updated. Ensure you are signed in as Secretary.",
        },
        { status: 403 }
      );
    }

    // Ensure unit_owners link exists if we created a new owner row for a unit
    if (!input.owner_id && input.unit_code_norm && savedRow.id) {
      const { data: unitRow } = await supabase
        .from("units")
        .select("id, primary_owner_display_mr")
        .eq("unit_code_norm", input.unit_code_norm)
        .maybeSingle();
      if (unitRow?.id) {
        await supabase.from("unit_owners").upsert(
          {
            unit_id: unitRow.id,
            owner_id: savedRow.id,
            role: "PRIMARY",
            raw_source_name: unitRow.primary_owner_display_mr || input.full_name_mr,
            is_active: true,
          },
          { onConflict: "unit_id,owner_id,role" }
        );
      }
    }

    invalidateDatasetCache();

    return NextResponse.json({
      persisted: true,
      contact: {
        owner_id: String(savedRow.id),
        full_name_mr: String(savedRow.full_name_mr || input.full_name_mr),
        full_name_norm: String(savedRow.full_name_norm || input.full_name_norm),
        phone: (savedRow.phone as string) || null,
        alternate_phone: (savedRow.alternate_phone as string) || null,
        whatsapp_number: (savedRow.whatsapp_number as string) || null,
        email: (savedRow.email as string) || null,
        whatsapp_opt_in: savedRow.whatsapp_opt_in !== false,
        address_line1: (savedRow.address_line1 as string) || null,
        address_line2: (savedRow.address_line2 as string) || null,
        city: (savedRow.city as string) || null,
        state: (savedRow.state as string) || null,
        pincode: (savedRow.pincode as string) || null,
        is_resident: Boolean(savedRow.is_resident),
        notes: (savedRow.notes as string) || null,
      },
    });
  } catch (err) {
    console.error("PATCH /api/owners/contact error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
