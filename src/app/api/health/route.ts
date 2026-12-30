import { NextResponse } from "next/server";
import { isSupabaseConfiguredServer } from "@/lib/supabase/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    society: "Vakratund Plaza CHS Ltd.",
    supabaseConfigured: isSupabaseConfiguredServer(),
    timestamp: new Date().toISOString(),
  });
}
