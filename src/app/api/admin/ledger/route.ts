import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/apiAuth";

/** GET - latest ledger entries across the platform. */
export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const { data, error } = await createAdminClient()
      .from("ledger_transactions")
      .select("id, transaction_ref, account, debit_kobo, credit_kobo, reference, created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw error;
    return NextResponse.json({ success: true, entries: data || [] });
  } catch (err) {
    console.error("GET /api/admin/ledger error:", err);
    return NextResponse.json({ success: false, error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
