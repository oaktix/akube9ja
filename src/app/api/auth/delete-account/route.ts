import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/apiAuth";

/**
 * POST - removes the login and personal data. The anonymised profile row stays so the
 * other party's order history and the ledger remain intact.
 */
export async function POST() {
  try {
    const auth = await requireUser();
    if (auth.response) return auth.response;
    const { id, isAdmin } = auth.user;
    if (isAdmin) {
      return NextResponse.json(
        { success: false, error: "Admin accounts cannot be deleted here." },
        { status: 403 }
      );
    }

    const supabase = createAdminClient();
    const { data: open, error: openErr } = await supabase
      .from("offers")
      .select("id")
      .or(`buyer_id.eq.${id},seller_id.eq.${id}`)
      .in("status", ["accepted", "escrow_funded", "in_collection", "disputed"])
      .limit(1);
    if (openErr) throw openErr;
    if (open?.length) {
      return NextResponse.json(
        { success: false, error: "Finish or cancel your active orders before deleting your account." },
        { status: 409 }
      );
    }

    const { error: offersErr } = await supabase
      .from("offers")
      .update({ status: "cancelled" })
      .or(`buyer_id.eq.${id},seller_id.eq.${id}`)
      .in("status", ["pending", "countered"]);
    if (offersErr) throw offersErr;

    const { error: listingsErr } = await supabase
      .from("listings")
      .update({ status: "removed" })
      .eq("seller_id", id)
      .neq("status", "sold");
    if (listingsErr) throw listingsErr;

    await supabase.from("push_subscriptions").delete().eq("user_id", id);
    await supabase.from("notifications").delete().eq("user_id", id);

    const { error: profileErr } = await supabase
      .from("profiles")
      .update({
        full_name: "Deleted user",
        email: `deleted_${id}@deleted.invalid`,
        phone_number: null,
        pending_phone_number: null,
        phone_verified: false,
        avatar_url: null,
        date_of_birth: null,
        house_number: null,
        landmark: null,
        nin: null,
        bvn: null,
        is_nin_verified: false,
        is_bvn_verified: false,
      })
      .eq("id", id);
    if (profileErr) throw profileErr;

    const { error: authErr } = await supabase.auth.admin.deleteUser(id);
    if (authErr) throw authErr;

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("POST /api/auth/delete-account error:", err);
    return NextResponse.json({ success: false, error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
