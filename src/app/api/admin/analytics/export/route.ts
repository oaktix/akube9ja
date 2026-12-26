import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/apiAuth";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

function toCsv(rows: any[], headers: string[]) {
  const escape = (val: any) => {
    if (val === null || val === undefined) return "";
    // A leading apostrophe stops spreadsheets running user text as a formula
    const s = /^[=+\-@\t\r]/.test(String(val)) && typeof val !== "number" ? `'${val}` : String(val);
    if (s.includes(",") || s.includes('"') || s.includes("\n")) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const headerLine = headers.join(",");
  const body = rows.map((r) => headers.map((h) => escape(r[h])).join(","));
  return [headerLine, ...body].join("\n");
}

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAdmin();
    if (auth.response) return auth.response;

    const supabase = createAdminClient();
    const { searchParams } = new URL(request.url);
    const report = searchParams.get("report") || "revenue"; // revenue, users, marketplace, operations, compliance
    const range = searchParams.get("range") || "30d";

    const filename = `akube9ja-${report}-${range}-${new Date().toISOString().slice(0, 10)}.csv`;

    if (report === "revenue") {
      const { data: offers } = await supabase
        .from("offers")
        .select("id, amount_kobo, status, created_at, updated_at, listing_id, buyer_id, seller_id")
        .order("created_at", { ascending: false });

      const rows = (offers || []).map((o) => ({
        offer_id: o.id,
        status: o.status,
        amount_naira: Math.round(Number(o.amount_kobo || 0) / 100),
        amount_kobo: o.amount_kobo || 0,
        created_at: o.created_at,
        updated_at: o.updated_at,
        listing_id: o.listing_id,
        buyer_id: o.buyer_id,
        seller_id: o.seller_id,
      }));

      return new NextResponse(toCsv(rows, ["offer_id", "status", "amount_naira", "amount_kobo", "created_at", "updated_at", "listing_id", "buyer_id", "seller_id"]), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    if (report === "users") {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name, email, role, is_nin_verified, is_bvn_verified, created_at")
        .order("created_at", { ascending: false });

      const rows = (profiles || []).map((p) => ({
        user_id: p.id,
        full_name: p.full_name,
        email: p.email,
        role: p.role,
        nin_verified: p.is_nin_verified ? "yes" : "no",
        bvn_verified: p.is_bvn_verified ? "yes" : "no",
        created_at: p.created_at,
      }));

      return new NextResponse(toCsv(rows, ["user_id", "full_name", "email", "role", "nin_verified", "bvn_verified", "created_at"]), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    if (report === "listings") {
      const { data: listings } = await supabase
        .from("listings")
        .select("id, title, category, price_kobo, status, views, saves, seller_id, created_at")
        .order("created_at", { ascending: false });

      const rows = (listings || []).map((l) => ({
        listing_id: l.id,
        title: l.title,
        category: l.category,
        price_naira: Math.round(Number(l.price_kobo || 0) / 100),
        status: l.status,
        views: l.views,
        saves: l.saves,
        seller_id: l.seller_id,
        created_at: l.created_at,
      }));

      return new NextResponse(toCsv(rows, ["listing_id", "title", "category", "price_naira", "status", "views", "saves", "seller_id", "created_at"]), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    if (report === "ledger") {
      const { data: ledger } = await supabase
        .from("ledger_transactions")
        .select("id, transaction_ref, account, debit_kobo, credit_kobo, reference, created_at")
        .order("created_at", { ascending: false });

      const rows = (ledger || []).map((l) => ({
        ledger_id: l.id,
        transaction_ref: l.transaction_ref,
        account: l.account,
        debit_naira: Math.round(Number(l.debit_kobo || 0) / 100),
        credit_naira: Math.round(Number(l.credit_kobo || 0) / 100),
        debit_kobo: l.debit_kobo,
        credit_kobo: l.credit_kobo,
        reference: l.reference,
        created_at: l.created_at,
      }));

      return new NextResponse(toCsv(rows, ["ledger_id", "transaction_ref", "account", "debit_naira", "credit_naira", "debit_kobo", "credit_kobo", "reference", "created_at"]), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    // Default: revenue
    const { data: offers } = await supabase
      .from("offers")
      .select("id, amount_kobo, status, created_at")
      .order("created_at", { ascending: false });

    const rows = (offers || []).map((o) => ({
      offer_id: o.id,
      status: o.status,
      amount_naira: Math.round(Number(o.amount_kobo || 0) / 100),
      created_at: o.created_at,
    }));

    return new NextResponse(toCsv(rows, ["offer_id", "status", "amount_naira", "created_at"]), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err: any) {
    console.error("GET /api/admin/analytics/export error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to export analytics" },
      { status: 500 }
    );
  }
}
