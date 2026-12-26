import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/apiAuth";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

function parseRange(searchParams: URLSearchParams) {
  const range = searchParams.get("range") || "30d";
  const days = range === "7d" ? 7 : range === "90d" ? 90 : 30;
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  const start = new Date(end);
  start.setDate(start.getDate() - days + 1);
  start.setHours(0, 0, 0, 0);
  return { start, end, days, range };
}

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const supabase = createAdminClient();
    const { searchParams } = new URL(request.url);
    const { start, end, days, range } = parseRange(searchParams);

    // All offers in range for escrow aging & OTP stats
    const { data: offers, error: offErr } = await supabase
      .from("offers")
      .select("id, status, amount_kobo, created_at, updated_at, otp_code, otp_verified_at")
      .gte("created_at", start.toISOString())
      .lte("created_at", end.toISOString())
      .order("created_at", { ascending: true });

    if (offErr) console.warn("Operations offers query:", offErr.message);

    // Escrow aging: how long funds have been locked (escrow_funded / in_collection not completed)
    const now = new Date();
    let totalEscrowAgingDays = 0;
    let escrowAgingCount = 0;
    let activeEscrowAmount = 0;
    for (const o of offers || []) {
      if ((o.status === "escrow_funded" || o.status === "in_collection") && o.created_at) {
        const created = new Date(o.created_at).getTime();
        const diffDays = (now.getTime() - created) / (1000 * 60 * 60 * 24);
        totalEscrowAgingDays += diffDays;
        escrowAgingCount += 1;
        activeEscrowAmount += Number(o.amount_kobo || 0);
      }
    }
    const avgEscrowAgingDays = escrowAgingCount > 0 ? Math.round(totalEscrowAgingDays / escrowAgingCount * 10) / 10 : 0;

    // OTP verification stats
    let otpIssued = 0;
    let otpVerified = 0;
    for (const o of offers || []) {
      if (o.otp_code) otpIssued += 1;
      if (o.otp_verified_at) otpVerified += 1;
    }
    const otpSuccessRate = otpIssued > 0 ? Math.round((otpVerified / otpIssued) * 100) : 0;

    // Cancellations by reason-ish (status = cancelled / rejected / withdrawn / expired)
    const cancelled = offers?.filter((o) => o.status === "cancelled").length || 0;
    const rejected = offers?.filter((o) => o.status === "rejected").length || 0;
    const expired = offers?.filter((o) => o.status === "expired").length || 0;
    const withdrawn = offers?.filter((o) => o.status === "withdrawn").length || 0;

    // Dispute-like offers
    const disputed = offers?.filter((o) => o.status === "disputed").length || 0;

    // Collection completion: in_collection -> completed within range
    const collectionStarted = offers?.filter((o) => o.status === "in_collection").length || 0;
    const collectionCompleted = offers?.filter((o) => o.status === "completed" && o.updated_at >= start.toISOString()).length || 0;

    return NextResponse.json({
      success: true,
      range,
      days,
      start: start.toISOString().slice(0, 10),
      end: end.toISOString().slice(0, 10),
      escrow: {
        activeEscrowAmountKobo: activeEscrowAmount,
        activeEscrowAmountNaira: Math.round(activeEscrowAmount / 100),
        activeEscrowCount: escrowAgingCount,
        avgEscrowAgingDays,
      },
      otp: {
        otpIssued,
        otpVerified,
        otpSuccessRate,
      },
      cancellations: {
        cancelled,
        rejected,
        expired,
        withdrawn,
        total: cancelled + rejected + expired + withdrawn,
      },
      disputes: {
        disputed,
      },
      collection: {
        collectionStarted,
        collectionCompleted,
        completionRate: collectionStarted > 0 ? Math.round((collectionCompleted / collectionStarted) * 100) : 0,
      },
    });
  } catch (err: any) {
    console.error("GET /api/admin/analytics/operations error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to compute operations analytics" },
      { status: 500 }
    );
  }
}
